import type { KeyboardEvent } from 'react';

/**
 * 送信してよい Enter か。日本語入力で変換を確定する Enter は送信に数えない。
 * Safari は確定の Enter で isComposing が false のまま keyCode 229 を出すので、両方を見る。
 */
export function isSubmitEnter(e: KeyboardEvent): boolean {
  return e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229;
}
