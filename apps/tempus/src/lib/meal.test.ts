import { describe, expect, it } from 'vitest';
import {
  eatenOn, formatMealMessage, mealSlot, parseMealResult,
} from '../../supabase/functions/_shared/meal';

const jst = (s: string) => Date.parse(`${s}+09:00`);
const rice = { name: 'ご飯', amount: '茶碗1杯', kcal: 234, protein_g: 3.8, fat_g: 0.5, carb_g: 55.7, fiber_g: 2.3 };
const egg = { name: '目玉焼き', amount: '1個', kcal: 100, protein_g: 7.1, fat_g: 7.4, carb_g: 0.2, fiber_g: 0 };

describe('食べた時間帯', () => {
  it.each([
    ['2026-12-22T07:30:00', 'breakfast'],
    ['2026-12-22T10:29:00', 'breakfast'],
    ['2026-12-22T10:30:00', 'lunch'],
    ['2026-12-22T15:00:00', 'snack'],
    ['2026-12-22T17:00:00', 'dinner'],
    ['2026-12-23T01:00:00', 'dinner'],
  ])('%s は %s', (at, slot) => expect(mealSlot(jst(at))).toBe(slot));

  it('4時より前は前日の食事に数える', () => {
    expect(eatenOn(jst('2026-12-23T03:59:00'))).toBe('2026-12-22');
    expect(eatenOn(jst('2026-12-23T04:00:00'))).toBe('2026-12-23');
  });
});

describe('読み取り結果の検査', () => {
  it('合計は品目から計算する', () => {
    const r = parseMealResult({ is_meal: true, dishes: [rice, egg], kcal: 9999 });
    expect(r).toMatchObject({ total: { kcal: 334, protein_g: 10.9, fat_g: 7.9, carb_g: 55.9, fiber_g: 2.3 } });
  });
  it('食事でない写真を受け付ける', () => expect(parseMealResult({ is_meal: false })).toEqual({ isMeal: false }));
  it.each([
    [null], [{}], [{ is_meal: true, dishes: [] }],
    [{ is_meal: true, dishes: [{ ...rice, name: '' }] }],
    [{ is_meal: true, dishes: [{ ...rice, kcal: '234' }] }],
    [{ is_meal: true, dishes: [{ ...rice, kcal: -1 }] }],
    [{ is_meal: true, dishes: [{ ...rice, kcal: 99999 }] }],
  ])('壊れた結果は理由つきで断る %#', (input) => expect(parseMealResult(input)).toHaveProperty('error'));
});

it('LINE に送る文面', () => {
  const r = parseMealResult({ is_meal: true, dishes: [rice, egg], advice: '昼のおすすめ: 鮭の定食' });
  if (!('isMeal' in r) || !r.isMeal) throw new Error('unreachable');
  expect(formatMealMessage('breakfast', r, r.total)).toBe([
    '朝食 約334kcal', 'たんぱく質11g / 脂質8g / 炭水化物56g（うち食物繊維2g）', '',
    '・ご飯（茶碗1杯） 約234kcal', '・目玉焼き（1個） 約100kcal', '',
    '今日の合計 約334kcal', 'たんぱく質11g / 脂質8g / 炭水化物56g（うち食物繊維2g）', '',
    '昼のおすすめ: 鮭の定食', '', '※写真からの目安',
  ].join('\n'));
});
