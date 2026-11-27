import { supabase } from './supabase';
import { dayBoundsUtc } from './dates';
import type { CalendarEvent, BusyBlock } from '../types/domain';

/**
 * カレンダーの取り込みをサーバー側に依頼する。
 *
 * 以前はここでブラウザから直接Googleを叩いていたが、provider_token は再読み込みで
 * 消えるため「ログイン直後の一瞬」しか取り込めず、実質ずっと空だった。
 * いまは初回に受け取った更新用トークンをサーバーへ預け、サーバーが取り直す。
 */
export type CalendarSync = {
  state: 'synced' | 'no_token' | 'failed';
  /** うまくいかなかった理由（サーバーが返した文言）。画面にそのまま出す */
  message: string | null;
};

export async function syncGoogleDay(): Promise<CalendarSync> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) return { state: 'no_token', message: null };

  // ログイン直後だけ更新用トークンが載っている。載っていれば預ける（以後は不要）。
  const refreshToken = data.session.provider_refresh_token ?? undefined;

  const { data: res, error } = await supabase.functions.invoke('calendar-sync', {
    body: refreshToken ? { refreshToken } : {},
  });
  // 409/502 などはエラー扱いで返ってくる。中身を読まないと「失効」か「一時的な失敗」か区別できず、
  // 以前は何でも「読めなかった」とだけ出ていた
  let body = res as { ok?: boolean; needsReconnect?: boolean; error?: string } | null;
  if (error) {
    const ctx = (error as { context?: unknown }).context;
    body = ctx instanceof Response ? await ctx.json().catch(() => null) : null;
    if (!body) return { state: 'failed', message: error.message };
  }
  if (body?.ok === true) return { state: 'synced', message: null };
  // needsReconnect = 一度もトークンを預けていない or 失効した。ログインし直しが要る
  return { state: body?.needsReconnect ? 'no_token' : 'failed', message: body?.error ?? null };
}

/**
 * キャッシュにある予定を全部読む（サーバーが取り込むのは前2日〜3週間先なので数百件に収まる）。
 * 以前は今日の分しか読まず、カレンダーの週・月表示に今日以外の予定が出ていなかった。
 */
export async function loadCachedEvents(): Promise<CalendarEvent[]> {
  const { data, error } = await supabase
    .from('calendar_events_cache')
    .select('*')
    .order('start_at');
  if (error || !data) return [];
  return data.map((r: Record<string, unknown>) => ({
    id: r.id as string,
    ownerId: r.owner_id as string,
    googleEventId: r.google_event_id as string,
    calendarId: r.calendar_id as string,
    title: r.title as string,
    startAt: r.start_at as string,
    endAt: r.end_at as string,
    isAllDay: r.is_all_day as boolean,
    syncedAt: r.synced_at as string,
  }));
}

/** その日にかかる予定だけ（時間割用） */
export function eventsOnDay(events: CalendarEvent[], day: string, tz: string): CalendarEvent[] {
  const { start, end } = dayBoundsUtc(day, tz);
  return events.filter((e) => Date.parse(e.startAt) < end.getTime() && Date.parse(e.endAt) > start.getTime());
}

/** 終日予定は時間を塞がない（塞ぐと一日中どこにも置けなくなる） */
export function toBusyBlocks(events: CalendarEvent[]): BusyBlock[] {
  return events
    .filter((e) => !e.isAllDay)
    .map((e) => ({ start: e.startAt, end: e.endAt }));
}
