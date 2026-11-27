import { describe, expect, it } from 'vitest';
import { clipPostText, notesDuplicateClip } from './xPost';

describe('clipPostText', () => {
  it('URLが本文に無ければ末尾に足す', () => {
    expect(clipPostText({ text: '新着', url: 'https://a.jp/x' })).toBe('新着\nhttps://a.jp/x');
  });
  it('URLが本文に含まれていれば二重にしない', () => {
    expect(clipPostText({ text: '新着 https://a.jp/x', url: 'https://a.jp/x' })).toBe('新着 https://a.jp/x');
  });
  it('URLが無ければ本文だけ', () => {
    expect(clipPostText({ text: '本文', url: null })).toBe('本文');
  });
});

describe('notesDuplicateClip', () => {
  const clip = { text: '霞が関ビル\nhttps://builtjapan.com/en/buildings/x/', url: 'https://builtjapan.com/en/buildings/x/' };
  it('メモが文案と同じ文面なら重複', () => {
    expect(notesDuplicateClip('霞が関ビル\nhttps://builtjapan.com/en/buildings/x/\n', [clip])).toBe(true);
  });
  it('URLを足した貼る文字列と同じでも重複', () => {
    expect(notesDuplicateClip('新着\nhttps://a.jp/x', [{ text: '新着', url: 'https://a.jp/x' }])).toBe(true);
  });
  it('違う文面や空のメモは重複ではない', () => {
    expect(notesDuplicateClip('記事の写真を確認する', [clip])).toBe(false);
    expect(notesDuplicateClip(null, [clip])).toBe(false);
  });
});
