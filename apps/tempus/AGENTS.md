# Tempus

時間割型タスク管理 PWA（本番稼働中）。本番: https://divine-breeze-3e59.itsuki9978miya.workers.dev

- 仕様の正は `docs/SPEC.md`、型の正は `src/types/domain.ts`。セットアップ・デプロイ手順は `README.md`
- 構成: 画面は Cloudflare Workers／DB と Edge Functions は Supabase（ref `nucqcatwhwdjsphetops`）／LINE 公式アカウントからも起票可
- 開発: `npm run dev`・`npm test`・`npm run verify:db`（PGlite で migration と RLS を検証）・`npm run build`
- Edge Functions（`supabase/functions/`）: `plan-review`（毎朝7時の見立て）・`calendar-sync`・`line-webhook`・`agent-ingest`（ルーティンからのタスク登録口）・`meal-ingest`（食事の写真の読み取り結果の受け口）・`usage-guard`・共通は `_shared/`
- migration は `supabase/migrations/` の連番。`*.prod.sql` は本番専用（cron 等）

## 方針・注意

- **Tempus は無料のタスク管理。AI（Claude API 等の従量課金）は呼ばない**。AI 連携を提案・追加しない。plan-review は `ANTHROPIC_API_KEY` を設定せず計算だけで見立てを作る（Claude 経路のコードは残っているが使わない）
- 食事の記録（2026-12-22、本人の依頼）: LINE に写真を送ると claude.ai のルーティンが読み取り、`meals` に保存して LINE に結果を返す。Tempus から AI の API は呼ばず、プランの使用量で動く。設定とルーティンの指示文は `supabase/functions/meal-ingest/README.md`
- 貼るだけの文案は `clips`。`kind` が `x_post`（投稿文）なら「本文をコピー」と「投稿した」ボタン。タスクに付いた投稿文で「投稿した」を押すとタスクも完了になる（そのタスクの投稿文が全部投稿済みになった時）。X を開くボタンは 2026-11-28 に廃止。メモが投稿文と同じ文面なら詳細ではメモを隠す（Built Japan は notes と clips に同じ文を入れて送るため。`src/lib/xPost.ts`）。`note`（参考メモ）はコピーのみ。agent-ingest は kind 省略時に送信元で決める（秘書 → note。`_shared/clipKind.ts`）。`clips[].taskDedupeKey` を task の `dedupeKey` と一致させないとタスクに紐付かない
- Tempus はプッシュ通知しない。開いた時に見えるだけ
- `supabase` CLI は Mac のターミナル.app から叩く（非TTYだとキーチェーン待ちで無言でハングする）。`wrangler` は非TTYでも通る
- デプロイ: 画面は `npm run deploy`（build → wrangler で Worker `divine-breeze-3e59` へ。`wrangler.jsonc`）。Edge Function は `npx supabase functions deploy <name>`、migration は `npx supabase db push`、secrets は `npx supabase secrets list/set`
- 使い終わった設計メモは `docs/archive/`
- デザイン（2026-11-27〜）: アイコン（白地のドット方眼＋青いチェックボックス）に合わせた白×青。色は `src/styles.css` 冒頭のトークンだけで決める（青 `#3d6df2`）。アイコン原画から `public/icon-*.png`・`apple-touch-icon.png`・`icon-maskable-512.png` を書き出し済み。ロゴは `src/components/Logo.tsx`
- 入力欄の Enter 送信は必ず `isSubmitEnter`（`src/lib/keys.ts`）を通す。日本語の変換確定の Enter で途中の文が起票されるのを防ぐため。「定常作業」（旧: 毎日やる作業・定期作業）は行を開くと登録した手順が見える
- 「検証」機能は 2026-11-28 に画面とコードから削除した。DB の `verifications` テーブル（`0019_verifications.sql`）は消していない（データを残すため）。定常作業の手順は行を開いて編集でき、次に起票される分から反映される
- 2026-11-28: 「今日の見立て」と「候補」（空き時間の提案ボタン）を画面とコードから削除。Edge Function `plan-review` と毎朝の cron（`0014_review_cron.prod.sql`）はまだ動いているが画面では使っていない。各段落は `src/components/Section.tsx` で見出しを押すと開閉でき、閉じた状態は端末ごとに localStorage に残る
- カレンダー連携（2026-11-28 改修）: `calendar-sync` は Google で表示中のカレンダーを全部取り込み、Google 側で消した予定はキャッシュからも消す。終日予定はカレンダーのタイムゾーンの0時で保存。画面は開いた時・アプリに戻った時・10分ごとに同期し、失敗理由をそのまま出す。OAuth が「テスト」公開だと更新用トークンが7日で切れる（README の 3.）
- 時間割は「今日」固定ではなく開いている日（App の `viewDay`、null=今日）を出す。日付送り・カレンダーのマスを押す・タスク詳細の「この日の時間割を見る」で切り替わり、ドラッグ・伸縮もその日に対して保存する。タスク詳細の「時間割」ブロックは scheduled_start/end を直接編集し、時間割とカレンダーは同じ値を読む
- プライバシーポリシーは `public/privacy.html`（Google OAuth 同意画面の本番公開に必要）。扱うデータを変えたら更新する。Service Worker のナビゲーション代替から外してある（`vite.config.ts` の `navigateFallbackDenylist`）
