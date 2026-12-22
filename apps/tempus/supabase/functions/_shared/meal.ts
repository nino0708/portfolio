// 食事の記録（line-webhook と meal-ingest）で共通に使う純粋関数。

export type MealSlot = 'breakfast' | 'lunch' | 'snack' | 'dinner';

export const SLOT_LABEL: Record<MealSlot, string> = {
  breakfast: '朝食', lunch: '昼食', snack: '間食', dinner: '夕食',
};

export interface Nutrition {
  kcal: number;
  protein_g: number;
  fat_g: number;
  carb_g: number;
  fiber_g: number;
}

export interface Dish extends Nutrition {
  name: string;
  amount: string;
}

export type MealResult =
  | { isMeal: false }
  | { isMeal: true; dishes: Dish[]; total: Nutrition; advice: string };

const NUTRIENTS = ['kcal', 'protein_g', 'fat_g', 'carb_g', 'fiber_g'] as const;
const MAX_DISHES = 20;
// 1品としてありえない値は読み取りの誤りとみなす
const MAX_VALUE: Nutrition = { kcal: 5000, protein_g: 500, fat_g: 500, carb_g: 1000, fiber_g: 200 };

const HOUR = 3600_000;
const JST = 9 * HOUR;
// 0時〜3時台の食事は前日の夕食として数える
const DAY_STARTS_AT = 4 * HOUR;

export function mealSlot(at: number): MealSlot {
  const d = new Date(at + JST);
  const minutes = d.getUTCHours() * 60 + d.getUTCMinutes();
  if (minutes < 4 * 60) return 'dinner';
  if (minutes < 10 * 60 + 30) return 'breakfast';
  if (minutes < 15 * 60) return 'lunch';
  if (minutes < 17 * 60) return 'snack';
  return 'dinner';
}

export function eatenOn(at: number): string {
  return new Date(at + JST - DAY_STARTS_AT).toISOString().slice(0, 10);
}

export function sumNutrition(items: Partial<Record<keyof Nutrition, unknown>>[]): Nutrition {
  const total: Nutrition = { kcal: 0, protein_g: 0, fat_g: 0, carb_g: 0, fiber_g: 0 };
  for (const item of items) {
    for (const k of NUTRIENTS) total[k] += Number(item[k] ?? 0);
  }
  for (const k of NUTRIENTS) total[k] = Math.round(total[k] * 10) / 10;
  return total;
}

/** ルーティンが送ってきた読み取り結果を検査する。合計は送らせず、品目から計算する */
export function parseMealResult(input: unknown): MealResult | { error: string } {
  if (typeof input !== 'object' || input === null) return { error: 'JSONオブジェクトを送ってください' };
  const body = input as Record<string, unknown>;
  if (body.is_meal === false) return { isMeal: false };
  if (body.is_meal !== true) return { error: 'is_meal は true か false' };
  if (!Array.isArray(body.dishes) || body.dishes.length === 0) return { error: 'dishes が空です' };
  if (body.dishes.length > MAX_DISHES) return { error: `dishes は${MAX_DISHES}品まで` };

  const dishes: Dish[] = [];
  for (const [i, raw] of body.dishes.entries()) {
    const d = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
    if (typeof d.name !== 'string' || !d.name.trim()) return { error: `dishes[${i}].name がありません` };
    const dish: Dish = {
      name: d.name.trim().slice(0, 60),
      amount: typeof d.amount === 'string' ? d.amount.trim().slice(0, 40) : '',
      kcal: 0, protein_g: 0, fat_g: 0, carb_g: 0, fiber_g: 0,
    };
    for (const k of NUTRIENTS) {
      const v = d[k];
      if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > MAX_VALUE[k]) {
        return { error: `dishes[${i}].${k} は0〜${MAX_VALUE[k]}の数値` };
      }
      dish[k] = v;
    }
    dishes.push(dish);
  }

  const advice = typeof body.advice === 'string' ? body.advice.trim().slice(0, 1000) : '';
  return { isMeal: true, dishes, total: sumNutrition(dishes), advice };
}

const macros = (n: Nutrition) =>
  `たんぱく質${Math.round(n.protein_g)}g / 脂質${Math.round(n.fat_g)}g / ` +
  `炭水化物${Math.round(n.carb_g)}g（うち食物繊維${Math.round(n.fiber_g)}g）`;

export function formatMealMessage(
  slot: MealSlot,
  result: Extract<MealResult, { isMeal: true }>,
  dayTotal: Nutrition,
): string {
  const lines = [
    `${SLOT_LABEL[slot]} 約${Math.round(result.total.kcal)}kcal`,
    macros(result.total),
    '',
    ...result.dishes.map((d) =>
      `・${d.name}${d.amount ? `（${d.amount}）` : ''} 約${Math.round(d.kcal)}kcal`),
    '',
    `今日の合計 約${Math.round(dayTotal.kcal)}kcal`,
    macros(dayTotal),
  ];
  if (result.advice) lines.push('', result.advice);
  lines.push('', '※写真からの目安');
  return lines.join('\n');
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function randomToken(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join('');
}
