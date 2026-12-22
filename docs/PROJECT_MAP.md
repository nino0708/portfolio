# プロジェクト地図

必要なときだけ読む。常に読まれるのは直下の `AGENTS.md` だけ（Claude Code は `CLAUDE.md` 経由で読む）。

## ディレクトリ

| パス | 中身 |
|---|---|
| `apps/tempus/` | 時間割型タスク管理 PWA（本番稼働中）。詳細は `apps/tempus/AGENTS.md` |
| `apps/kaikei-app/` | 団体会計アプリ（Flask + SQLite）。詳細は `apps/kaikei-app/AGENTS.md` |
| `apps/drink-calc/` | 飲み会のお酒の本数・費用計算（単一HTML、開くだけ） |
| `apps/brand/builtjapan/`・`apps/brand/friday/` | X用ヘッダー・アイコン素材（ヘッドレス Chrome で `out/` に書き出し） |
| `tools/` | スクリプト: `friday-assistant`（LINE通知）・`dividend-portfolio`（高配当株の買付）・`youtube/yt.py`（`/youtube` スキルが使う）・`screenshot.py` |
| `docs/` | この地図・`routines.md`（ルーティン一覧）・`friday-persona.md`・`cc-features.md`（Claude Code 便利機能カタログ）・`archive/`（使い終わった設計メモ） |
| `.claude/` | `agents/`（aws-ops-advisor・friday-analyst・security-reviewer）・`commands/`（design・drive-up・friday-new-dept・new-skill）・`skills/`（本体は `.agents/skills/`）・`settings.json` |


## 起動

```bash
cd apps/tempus && npm install && npm run dev        # Tempus
cd apps/kaikei-app && pip install -r requirements.txt && python app.py   # 会計 → http://localhost:5050
cd tools/friday-assistant && npm install && node scripts/scheduler.js        # .env に LINE_TOKEN
```

## デザイン作業

`/design` で Google Design MCP（`.mcp.json`、`https://design.googleapis.com/mcp`）を使う。好みは memory `user_design_taste.md`（クリーン＋色味・ホーム感）。

## 関連

- ブログ本番は GitHub `nino0708/blog`（このリポジトリには置かない）
- memory: `~/.claude/projects/-Users-itsukinino-portfolio/memory/`
