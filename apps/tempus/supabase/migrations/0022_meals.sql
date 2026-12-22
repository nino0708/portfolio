-- 食事の記録。LINE に送られた写真を Claude のルーティンが読み取り、meal-ingest が書き込む。
--
-- 写真そのものは保存しない（0009 の「画像を Supabase に置かない」方針）。LINE のメッセージIDだけを
-- 持ち、読み取りの時に LINE から取り直す。

create table public.meals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  line_message_id text not null unique,
  eaten_at timestamptz not null,
  -- 夜更けの食事を前日に数えるため、eaten_at の日付とは一致しないことがある（_shared/meal.ts）
  eaten_on date not null,
  slot text not null check (slot in ('breakfast', 'lunch', 'snack', 'dinner')),
  status text not null default 'pending'
    check (status in ('pending', 'done', 'not_meal', 'failed')),
  dishes jsonb not null default '[]'::jsonb,
  kcal numeric,
  protein_g numeric,
  fat_g numeric,
  carb_g numeric,
  fiber_g numeric,
  advice text,
  -- ルーティンに渡す、この1食だけに使える鍵。本体は残さずハッシュだけを持つ
  token_hash text not null,
  token_expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

comment on table public.meals is
  'LINE で送った食事の写真の読み取り結果。数値は写真からの目安。書き込みは Edge Function（service_role）だけが行う。';

create index meals_owner_eaten_idx on public.meals (owner_id, eaten_at desc);

alter table public.meals enable row level security;

create policy meals_select_own
  on public.meals for select
  using (owner_id = auth.uid());

revoke all on public.meals from anon, authenticated;
-- token_hash / token_expires_at はブラウザに見せる必要が無いので列を絞る
grant select (
  id, owner_id, eaten_at, eaten_on, slot, status, dishes,
  kcal, protein_g, fat_g, carb_g, fiber_g, advice, created_at
) on public.meals to authenticated;
