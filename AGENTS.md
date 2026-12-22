# portfolio

二瀬樹のポートフォリオ兼、個人ツール置き場。Mac のローカル clone は `~/portfolio`。

## どこに何があるか（詳細は必要なときだけ `docs/PROJECT_MAP.md`）

- `apps/tempus/` — タスク管理 PWA（本番稼働中）。触る前に `apps/tempus/AGENTS.md`
- `apps/kaikei-app/` — 団体会計アプリ（Flask）。触る前に `apps/kaikei-app/AGENTS.md`
- `apps/` のその他（`brand`・`drink-calc`）・`tools/`（`dividend-portfolio`・`friday-assistant`・`youtube`）— 小物アプリとスクリプト
- `docs/` — `routines.md`（Friday商事・Built Japan のルーティン一覧）・`friday-persona.md`・`archive/`
- ブログ（Built Japan）は別リポジトリ `nino0708/blog`
- `ai_moviemake/` — 動画編集の道具（whisper.cpp 文字起こし→テロップ焼き付け・Remotion・HyperFrames）。触る前に `ai_moviemake/AGENTS.md`。モデルとフォントは git 外で、`setup.sh` で取り直す

## Claude Code と Codex の共用

- 両方が同じフォルダを使う。分けるのは AI ごとではなくプロジェクトごと
- 説明書の本体は `AGENTS.md`。`CLAUDE.md` はそれを読み込むだけなので、共通の内容を書かない
- 共通スキルの本体は `.agents/skills/`。`.claude/skills/` にはフォルダへのリンクを置く
- 作業前に `git status` を見る。自分が作っていない未コミットの変更は、もう一方の AI の作業中かもしれないので触らず、ユーザーに確認する
- 実行しない: `rm -rf`・`git reset --hard`・force push・`git clean -f`・`git checkout -- `・`git restore .`・`git branch -D`

## 作業ルール

- ユーザーは日本語・短く端的な説明を好む。絵文字は使わない。ターミナル操作はそのまま貼れるコマンドで渡す
- Mac のシェルは zsh。`"..."` の中に `!` を入れない（履歴展開で失敗する）
- 新しいファイルは必ず git 管理下に入れて push する（過去に Tempus の大半が Mac にだけ残り、別セッションから見えなかった）
- コミットしない: `.env*`・`*.tfvars`・`*.tfstate*`・`settings.local.json`・`.mcp.json`・生成物（`tsbuildinfo` 等）
- `package-lock.json`・`deno.lock` は読まない（`.claude/settings.json` で拒否済み）。依存を知りたい時は `package.json` を見る
- 大きなファイルは全体を読まず、Grep で場所を絞ってから該当範囲だけ読む
- コメントは「なぜ」が非自明な時だけ。不要な抽象化はしない。SQL/XSS/コマンドインジェクションに注意
- **作業の区切りでは、このファイルか各アプリの AGENTS.md に「次のセッションが知っておくべきこと」を1〜2行で追記してコミットする**。長くなったら `docs/` に移し、ここは60行以内に保つ

## 最近の経緯

- 2026-09-25: Mac にだけあった Tempus 一式を main に取り込み（PR #15）、Claude 用の説明書を整備
- 2026-09-25: Tempus の plan-review に一度 API キーを設定したが外した（Tempus は AI を呼ばない方針）
- 2026-09-25: app-glow-up-weekly の残 PR #12〜#14 をマージし、関連コマンド・定期作業を削除
- 2026-09-25: トークン節約のため構成を再編（`claude code/` を廃止して平らに、AWS Summit 資料と Claude Code 公式ドキュメントの写しを削除、Terraform を `infra/` へ、会計アプリの app.py/app.js を分割）
- 2026-12-06: `ai_moviemake/` に動画編集環境を構築。Remotion は個人利用（無料枠）の前提で導入。HyperFrames の利用状況の送信は本人の指示で停止済み（`telemetry disable`）
- 2026-12-07: ちぴチャンネル（YouTube）のお試し雑学動画を Remotion で作成（`ai_moviemake/remotion/src/chipi/`）。キャラ名は ちぴ / chipi、絵は本人の表情シート。個人情報はピー・モザイクで隠す方針
- 2026-12-22: Claude Code と Codex の共用に対応（説明書の本体を `AGENTS.md`、スキルの本体を `.agents/skills/` に変更）
- 2026-12-22: 使っていないもの（valetudo・auto-blog・record-blog・content・reports・research_notes・問い合わせフォーム（infra・HTMLfiles）・cloudformation）を本人の判断で削除。必要なら git の履歴（`8d18b77` 以前）から戻せる。`accounting-app` は `kaikei-app` に改名
