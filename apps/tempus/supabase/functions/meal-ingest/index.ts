// Tempus: 食事の写真を読み取る Claude のルーティンと、LINE・DB の橋渡しをする Edge Function。
//
// 流れ: LINE に写真 → line-webhook が meals に行を作りルーティンを起動 → ルーティンがここから
// 写真と最近の食事を受け取り、読み取り結果を POST → ここが保存して LINE に送る。
// Tempus 自身は AI の API を呼ばない（従量課金を避ける方針。AGENTS.md）。
//
//   GET  ?id=<meal id>          … 食べた時間帯と最近の食事（JSON）
//   GET  ?id=<meal id>&image=1  … 写真（LINE から取り直して中継。保存しない）
//   POST ?id=<meal id>          … 読み取り結果
//
// 認証は x-meal-token。1食ごとに発行し、期限切れか結果の受け取り後は使えなくなる。
// 長く使える鍵をルーティンの指示文に書かずに済ませるため。

import { createClient } from 'npm:@supabase/supabase-js@2.45.0';
import {
  formatMealMessage, type MealSlot, parseMealResult, sha256Hex, sumNutrition,
} from '../_shared/meal.ts';

const need = (k: string): string => {
  const v = Deno.env.get(k);
  if (!v) throw new Error(`[meal-ingest] 環境変数 ${k} が未設定です`);
  return v;
};

const LINE_TOKEN = need('LINE_CHANNEL_ACCESS_TOKEN');
const db = createClient(need('SUPABASE_URL'), need('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { persistSession: false },
});

const RECENT_DAYS = 3;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

interface MealRow {
  id: string;
  owner_id: string;
  line_message_id: string;
  eaten_at: string;
  eaten_on: string;
  slot: MealSlot;
}

async function authorize(req: Request, id: string): Promise<MealRow | null> {
  const token = req.headers.get('x-meal-token') ?? '';
  if (!token || !UUID.test(id)) return null;
  // ハッシュ同士を DB で突き合わせるので、比較時間から鍵そのものは推測できない
  const { data, error } = await db.from('meals')
    .select('id, owner_id, line_message_id, eaten_at, eaten_on, slot')
    .eq('id', id)
    .eq('token_hash', await sha256Hex(token))
    .eq('status', 'pending')
    .gt('token_expires_at', new Date().toISOString())
    .maybeSingle();
  if (error) throw error;
  return data as MealRow | null;
}

async function sendImage(meal: MealRow): Promise<Response> {
  const res = await fetch(
    `https://api-data.line.me/v2/bot/message/${encodeURIComponent(meal.line_message_id)}/content`,
    { headers: { Authorization: `Bearer ${LINE_TOKEN}` } },
  );
  if (!res.ok) {
    console.error(`[meal-ingest] LINEから写真を取得できない: ${res.status} ${await res.text()}`);
    return json({ ok: false, error: `LINEから写真を取得できません（${res.status}）` }, 502);
  }
  return new Response(res.body, {
    headers: { 'Content-Type': res.headers.get('content-type') ?? 'image/jpeg' },
  });
}

async function sendContext(meal: MealRow): Promise<Response> {
  const since = new Date(Date.parse(meal.eaten_at) - RECENT_DAYS * 86400_000).toISOString();
  const { data, error } = await db.from('meals')
    .select('eaten_on, slot, dishes, kcal, protein_g, fat_g, carb_g, fiber_g')
    .eq('owner_id', meal.owner_id).eq('status', 'done')
    .gte('eaten_at', since).lt('eaten_at', meal.eaten_at)
    .order('eaten_at');
  if (error) throw error;
  return json({ ok: true, slot: meal.slot, eaten_on: meal.eaten_on, recent_meals: data });
}

async function pushLine(ownerId: string, text: string): Promise<boolean> {
  const { data: profile, error } = await db.from('profiles')
    .select('line_user_id').eq('id', ownerId).maybeSingle();
  if (error || !profile?.line_user_id) {
    console.error('[meal-ingest] 送り先のLINEユーザーIDが無い', error);
    return false;
  }
  // 結果は受け取りから数分後になり、返信用トークンの期限（約1分）が切れているので push を使う。
  // push は月200通の無料枠を消費する。
  const res = await fetch('https://api.line.me/v2/bot/message/push', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${LINE_TOKEN}` },
    body: JSON.stringify({ to: profile.line_user_id, messages: [{ type: 'text', text: text.slice(0, 4900) }] }),
  });
  if (!res.ok) console.error(`[meal-ingest] push失敗: ${res.status} ${await res.text()}`);
  return res.ok;
}

async function saveResult(meal: MealRow, body: unknown): Promise<Response> {
  const result = parseMealResult(body);
  if ('error' in result) return json({ ok: false, error: result.error }, 400);

  const patch = result.isMeal
    ? { status: 'done', dishes: result.dishes, ...result.total, advice: result.advice || null }
    : { status: 'not_meal' };

  // status を条件に入れ、同じ結果が2回届いても1回しか保存・送信しない
  const { data: claimed, error } = await db.from('meals')
    .update(patch).eq('id', meal.id).eq('status', 'pending').select('id');
  if (error) throw error;
  if (!claimed?.length) return json({ ok: false, error: '受け取り済みです' }, 409);

  let text = '食事の写真ではなさそうなので、記録しませんでした';
  if (result.isMeal) {
    const { data: day, error: dayError } = await db.from('meals')
      .select('kcal, protein_g, fat_g, carb_g, fiber_g')
      .eq('owner_id', meal.owner_id).eq('eaten_on', meal.eaten_on).eq('status', 'done');
    if (dayError) throw dayError;
    text = formatMealMessage(meal.slot, result, sumNutrition(day ?? []));
  }
  return json({ ok: true, linePushed: await pushLine(meal.owner_id, text) });
}

Deno.serve(async (req) => {
  if (req.method !== 'GET' && req.method !== 'POST') return json({ ok: false, error: 'GETかPOSTのみ' }, 405);
  try {
    const params = new URL(req.url).searchParams;
    const meal = await authorize(req, params.get('id') ?? '');
    if (!meal) return json({ ok: false, error: '鍵が違うか、期限切れか、受け取り済みです' }, 401);
    if (req.method === 'POST') return await saveResult(meal, await req.json().catch(() => null));
    return params.get('image') ? await sendImage(meal) : await sendContext(meal);
  } catch (e) {
    console.error('[meal-ingest] 失敗', e);
    return json({ ok: false, error: 'サーバー側のエラー' }, 500);
  }
});
