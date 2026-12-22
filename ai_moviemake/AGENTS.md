# ai_moviemake

動画編集の道具箱。使い方・コマンドの正は `README.md`（作業する道具の節だけ読む）。

- `scripts/` — 文字起こし（`mojiokoshi.sh`）→ テロップ焼き付け（`telop.sh`）、表情シートの切り抜き（`chara_cut.py`）
- `remotion/` — React で作る動画。ちぴチャンネルは `remotion/src/chipi/`、台本・表情・ツッコミは `script.ts` だけ直す
- `hyperframes/` — HTML で作る図解動画。触る前に `hyperframes/AGENTS.md`
- `素材/` に元データ、`samples/` に途中の確認用、`完成/` に完成品を置く

## 注意

- 動画・音声・モデル・フォント・`tools/` は git に入っていない。消すと戻せないものがあるので、削除前に必ず確認する
- 個人情報（名前・住所・AWS のアカウント ID・メール・キー・請求情報）は、声はピー音、画面はモザイクで隠す
- 概要欄のクレジット「VOICEVOX:ずんだもん」は必須
- `npm audit fix --force` は実行しない（Remotion が古い版に戻って壊れる）
