import type { Clip } from '../types/domain';

/** 貼る文字列。URLが本文に含まれていなければ末尾に足す */
export function clipPostText(clip: Pick<Clip, 'text' | 'url'>): string {
  return clip.url && !clip.text.includes(clip.url) ? `${clip.text}\n${clip.url}` : clip.text;
}

/**
 * メモが文案のどれかと同じ文面か。
 * Built Japan のルーティンはメモと文案に同じ投稿文を入れてくるので、同じなら文案側だけ出す。
 */
export function notesDuplicateClip(notes: string | null, clips: Pick<Clip, 'text' | 'url'>[]): boolean {
  const n = notes?.trim();
  if (!n) return false;
  return clips.some((c) => c.text.trim() === n || clipPostText(c).trim() === n);
}
