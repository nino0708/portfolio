// Googleカレンダーをサーバー側で取り込む。
//
// これまではブラウザの session.provider_token で直接Googleを叩いていたが、
// あのトークンは再読み込みで消えるため「ログイン直後の一瞬」しか取得できなかった。
// 保存した更新用トークンからアクセストークンを取り直す方式にして、
// 再ログインなしで・cronからも取り込めるようにする。
//
// 呼び出し口は2つ:
//   ① ブラウザから … Authorization: Bearer <ユーザーのJWT>
//      初回は body に refreshToken を載せて渡す（以後はサーバーが持っている）
//   ② cron から   … x-calendar-sync-key: <共有シークレット>

import { createClient } from 'npm:@supabase/supabase-js@2';

const need = (k: string): string => {
  const v = Deno.env.get(k);
  if (!v) throw new Error(`環境変数 ${k} が未設定です`);
  return v;
};

const SUPABASE_URL = need('SUPABASE_URL');
const SERVICE_ROLE_KEY = need('SUPABASE_SERVICE_ROLE_KEY');
const GOOGLE_CLIENT_ID = need('GOOGLE_CLIENT_ID');
const GOOGLE_CLIENT_SECRET = need('GOOGLE_CLIENT_SECRET');
const SYNC_KEY = Deno.env.get('CALENDAR_SYNC_KEY') ?? '';
const OWNER_EMAIL = Deno.env.get('TEMPUS_OWNER_EMAIL') ?? '';

const DEFAULT_DAYS = 21;   // 何日先まで取り込むか。週表示と月表示の手前をカバーする
const MAX_EVENTS = 250;

const db = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } });

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-calendar-sync-key',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json', ...cors } });

function timingSafeEqual(a: string, b: string): boolean {
  const ab = new TextEncoder().encode(a);
  const bb = new TextEncoder().encode(b);
  let diff = ab.length ^ bb.length;
  const n = Math.max(ab.length, bb.length);
  for (let i = 0; i < n; i++) diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
  return diff === 0;
}

async function resolveOwner(req: Request): Promise<string | null> {
  const key = req.headers.get('x-calendar-sync-key');
  if (key && SYNC_KEY && timingSafeEqual(key, SYNC_KEY)) {
    if (!OWNER_EMAIL) throw new Error('TEMPUS_OWNER_EMAIL が未設定です');
    for (let page = 1; page <= 5; page++) {
      const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
      if (error) throw error;
      const hit = data.users.find((u) => u.email === OWNER_EMAIL);
      if (hit) return hit.id;
      if (data.users.length < 200) break;
    }
    throw new Error(`TEMPUS_OWNER_EMAIL(${OWNER_EMAIL}) のユーザーが見つかりません`);
  }
  const auth = req.headers.get('Authorization') ?? '';
  const jwt = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!jwt) return null;
  const { data, error } = await db.auth.getUser(jwt);
  if (error || !data.user) return null;
  return data.user.id;
}

/** 更新用トークンからアクセストークンを取り直す */
async function accessTokenFrom(refreshToken: string): Promise<string> {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.access_token) {
    // invalid_grant = 本人が連携を解除した / トークンが失効した。再ログインが要る
    throw new Error(`アクセストークンを取り直せない: ${body.error ?? res.status}`);
  }
  return body.access_token as string;
}

type GEvent = {
  id: string; summary?: string; status?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
};
type GCalendar = { id: string; summary?: string; selected?: boolean; hidden?: boolean; timeZone?: string };

/** 'YYYY-MM-DD' がそのタイムゾーンで何時間ずれているか（'+09:00' の形） */
function offsetOf(date: string, timeZone: string): string {
  try {
    const part = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
      .formatToParts(new Date(`${date}T12:00:00Z`))
      .find((p) => p.type === 'timeZoneName')?.value ?? '';
    return part.match(/GMT([+-]\d{2}:\d{2})/)?.[1] ?? '+00:00';
  } catch {
    return '+00:00';
  }
}

/**
 * 終日予定の境界。以前は UTC の0時で保存していたため、日本時間では朝9時〜翌朝9時になり
 * 終日予定が翌日のマスにも出ていた。カレンダーのタイムゾーンの0時にする。
 */
const allDayAt = (date: string, timeZone: string) => `${date}T00:00:00${offsetOf(date, timeZone)}`;

/** Googleの一覧APIは1回で最大250件。続きがあれば全部たどる */
async function fetchAllPages<T>(base: URL, token: string, key: 'items'): Promise<{ items: T[]; timeZone?: string }> {
  const items: T[] = [];
  let timeZone: string | undefined;
  let pageToken: string | undefined;
  for (let i = 0; i < 20; i++) {
    const url = new URL(base);
    if (pageToken) url.searchParams.set('pageToken', pageToken);
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body = await res.json() as { [k: string]: unknown; nextPageToken?: string; timeZone?: string };
    items.push(...((body[key] as T[]) ?? []));
    timeZone ??= body.timeZone;
    pageToken = body.nextPageToken;
    if (!pageToken) break;
  }
  return { items, timeZone };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ ok: false, error: 'POSTのみ' }, 405);

  let ownerId: string | null;
  try {
    ownerId = await resolveOwner(req);
  } catch (e) {
    return json({ ok: false, error: String(e) }, 500);
  }
  if (!ownerId) return json({ ok: false, error: '認証が必要です' }, 401);

  const body = await req.json().catch(() => ({}));
  const days = Math.min(60, Math.max(1, Number(body?.days) || DEFAULT_DAYS));

  // 初回だけブラウザが更新用トークンを渡してくる。以後はここに保存されたものを使う。
  if (typeof body?.refreshToken === 'string' && body.refreshToken.length > 10) {
    const { error } = await db.from('google_credentials').upsert({
      owner_id: ownerId,
      refresh_token: body.refreshToken,
      scope: typeof body?.scope === 'string' ? body.scope : null,
      updated_at: new Date().toISOString(),
      last_error: null,
    }, { onConflict: 'owner_id' });
    if (error) return json({ ok: false, error: `トークンを保存できない: ${error.message}` }, 500);
  }

  const { data: cred } = await db.from('google_credentials')
    .select('refresh_token').eq('owner_id', ownerId).maybeSingle();

  if (!cred?.refresh_token) {
    // まだ一度も渡されていない。ブラウザ側でログインし直せば渡ってくる。
    return json({ ok: false, needsReconnect: true, error: 'Googleの連携情報がまだ保存されていない' }, 409);
  }

  let token: string;
  try {
    token = await accessTokenFrom(cred.refresh_token);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await db.from('google_credentials')
      .update({ last_error: msg }).eq('owner_id', ownerId);
    return json({ ok: false, needsReconnect: true, error: msg }, 409);
  }

  const now = new Date();
  const timeMin = new Date(now.getTime() - 2 * 86400000);          // 少し過去も取る（今日の朝の予定など）
  const timeMax = new Date(now.getTime() + days * 86400000);

  // 主カレンダーだけでなく、Googleカレンダーで表示にしているカレンダーを全部取る
  // （仕事用・家族と共有など、別カレンダーに入れた予定が出てこなかったため）
  let calendars: GCalendar[];
  try {
    const list = new URL('https://www.googleapis.com/calendar/v3/users/me/calendarList');
    list.searchParams.set('maxResults', '250');
    const all = (await fetchAllPages<GCalendar>(list, token, 'items')).items;
    calendars = all.filter((c) => c.selected && !c.hidden);
    if (calendars.length === 0) calendars = [{ id: 'primary' }];
  } catch (e) {
    const msg = `カレンダーの一覧を読めない: ${e instanceof Error ? e.message : String(e)}`;
    await db.from('google_credentials').update({ last_error: msg }).eq('owner_id', ownerId);
    return json({ ok: false, error: msg }, 502);
  }

  const syncedAt = new Date().toISOString();
  let upserted = 0;
  let removed = 0;
  const failures: string[] = [];

  for (const cal of calendars) {
    const url = new URL(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(cal.id)}/events`);
    url.searchParams.set('timeMin', timeMin.toISOString());
    url.searchParams.set('timeMax', timeMax.toISOString());
    url.searchParams.set('singleEvents', 'true');   // 繰り返しは個々の予定に展開して取る
    url.searchParams.set('orderBy', 'startTime');
    url.searchParams.set('maxResults', String(MAX_EVENTS));

    let events: GEvent[];
    let calTz: string;
    try {
      const got = await fetchAllPages<GEvent>(url, token, 'items');
      events = got.items;
      calTz = got.timeZone ?? cal.timeZone ?? 'Asia/Tokyo';
    } catch (e) {
      // 1つのカレンダーが読めなくても、他は取り込む。消す処理もこのカレンダーはしない
      failures.push(`${cal.summary ?? cal.id}: ${e instanceof Error ? e.message : String(e)}`);
      continue;
    }

    const rows = events
      .filter((e) => e.status !== 'cancelled')
      .map((e) => {
        const isAllDay = !e.start?.dateTime;
        const s = e.start?.dateTime ?? (e.start?.date ? allDayAt(e.start.date, calTz) : null);
        const en = e.end?.dateTime ?? (e.end?.date ? allDayAt(e.end.date, calTz) : null);
        if (!s || !en) return null;
        return {
          owner_id: ownerId,
          google_event_id: e.id,
          calendar_id: cal.id,
          title: e.summary ?? '(無題)',
          start_at: s,
          end_at: en,
          is_all_day: isAllDay,
          synced_at: syncedAt,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);

    if (rows.length > 0) {
      const { error } = await db.from('calendar_events_cache')
        .upsert(rows, { onConflict: 'owner_id,calendar_id,google_event_id' });
      if (error) return json({ ok: false, error: `保存できない: ${error.message}` }, 500);
      upserted += rows.length;
    }

    // Google側で消した・範囲外へ動かした予定を消す。今回の取り込みで触れなかった行が該当する。
    // （以前はこれが無く、消した予定がいつまでも残っていた）
    const { count } = await db.from('calendar_events_cache')
      .delete({ count: 'exact' })
      .eq('owner_id', ownerId)
      .eq('calendar_id', cal.id)
      .lt('start_at', timeMax.toISOString())
      .gt('end_at', timeMin.toISOString())
      .lt('synced_at', syncedAt);
    removed += count ?? 0;
  }

  // 表示しなくなったカレンダーの予定と、取り込み範囲より古い予定は消す（無料枠のDB容量を食わないため）
  const keepIds = calendars.map((c) => c.id);
  const { count: dropped } = await db.from('calendar_events_cache')
    .delete({ count: 'exact' })
    .eq('owner_id', ownerId)
    .not('calendar_id', 'in', `(${keepIds.map((id) => `"${id.replace(/"/g, '')}"`).join(',')})`);
  const { count: old } = await db.from('calendar_events_cache')
    .delete({ count: 'exact' })
    .eq('owner_id', ownerId)
    .lt('end_at', timeMin.toISOString());
  const deleted = removed + (dropped ?? 0) + (old ?? 0);

  if (failures.length === calendars.length) {
    const msg = `カレンダーを読めない: ${failures.join(' / ')}`;
    await db.from('google_credentials').update({ last_error: msg }).eq('owner_id', ownerId);
    return json({ ok: false, error: msg }, 502);
  }

  await db.from('google_credentials')
    .update({ last_sync_at: syncedAt, last_error: failures.length ? failures.join(' / ') : null })
    .eq('owner_id', ownerId);

  return json({
    ok: true, upserted, deleted, days, calendars: calendars.length, failures,
    from: timeMin.toISOString(), to: timeMax.toISOString(),
  });
});
