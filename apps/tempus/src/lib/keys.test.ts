import { describe, expect, it } from 'vitest';
import type { KeyboardEvent } from 'react';
import { isSubmitEnter } from './keys';

const ev = (key: string, isComposing: boolean, keyCode: number) =>
  ({ key, keyCode, nativeEvent: { isComposing } }) as unknown as KeyboardEvent;

describe('isSubmitEnter', () => {
  it('ふつうの Enter は送信', () => {
    expect(isSubmitEnter(ev('Enter', false, 13))).toBe(true);
  });
  it('変換確定の Enter は送信しない', () => {
    expect(isSubmitEnter(ev('Enter', true, 229))).toBe(false);
  });
  it('Safari の確定 Enter（isComposing が false で keyCode 229）も送信しない', () => {
    expect(isSubmitEnter(ev('Enter', false, 229))).toBe(false);
  });
  it('Enter 以外は送信しない', () => {
    expect(isSubmitEnter(ev('a', false, 65))).toBe(false);
  });
});
