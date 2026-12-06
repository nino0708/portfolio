# ai_moviemake — 動画編集の道具箱

コマンドはすべて、ターミナルでこのフォルダ（`~/portfolio/ai_moviemake`）に移動してから使う。

```bash
cd ~/portfolio/ai_moviemake
```

## 入っているもの

| 道具 | やること | 場所 |
|---|---|---|
| FFmpeg | 動画を切る・つなぐ・文字を焼き付ける | Homebrew（Mac全体） |
| whisper.cpp | 話している言葉を文字にする（文字起こし） | Homebrew ＋ `models/` |
| Noto Sans CJK JP | テロップ用の日本語フォント（無料・商用利用可） | `fonts/` |
| Remotion | 文字や図をなめらかに動かす（React で動画を作る） | `remotion/` |
| HyperFrames | 図解やグラフを動画にする（HTML で動画を作る） | `hyperframes/` |

## 1. 文字起こし → テロップ

```bash
./scripts/mojiokoshi.sh ~/Movies/撮った動画.mp4
```

動画と同じ場所に `撮った動画.srt`（字幕ファイル）ができる。テキストエディタで開いて聞き間違いを直す。

```bash
./scripts/telop.sh ~/Movies/撮った動画.mp4
```

`撮った動画_テロップ.mp4` ができる。

- テロップの大きさ・色・ふちは `scripts/telop.sh` の上の方の数字を書き換える
- 1枚のテロップの文字数は `MOJISU=16 ./scripts/mojiokoshi.sh 動画.mp4` のように変えられる（既定20文字）

## 2. Remotion（文字や図の動き）

```bash
cd remotion
npm run dev                                       # ブラウザで見ながら編集
npx remotion render HelloWorld out/video.mp4      # 動画ファイルに書き出す
```

- 日本語フォントは `src/fonts.ts` の `japaneseFont` を `fontFamily` に指定すれば使える
- 料金: 個人・社員3人以下の会社・非営利なら無料。社員4人以上の会社の仕事で使うなら有料ライセンスが必要（[料金表](https://www.remotion.dev/docs/license/pricing)）

### ちぴチャンネルの雑学動画（お試し版）

台本・表情・ツッコミは `remotion/src/chipi/script.ts` だけ直せばよい。作り直す手順:

```bash
cd tools/macos-arm64 && ./run --host 127.0.0.1 --port 50021   # 1. VOICEVOX エンジンを起動（別のタブで動かしたまま）
```

```bash
cd remotion && node scripts/make-voices.ts   # 2. ずんだもんの声と長さ（public/chipi/）を作る
```

```bash
npx remotion render ChipiZatsugaku ../samples/raw.mp4   # 3. 書き出す（remotion フォルダで）
```

```bash
mkdir -p ../完成 && ffmpeg -i ../samples/raw.mp4 -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 -c:a aac -b:a 192k "../完成/ちぴチャンネル_雑学お試し.mp4"   # 4. 音量を YouTube の目安にそろえる
```

- git に入っていない素材: VOICEVOX エンジン（`tools/`）、声（make-voices で作り直せる）、効果音・BGM（`public/chipi/sfx`・`bgm`。出典とダウンロード先は `src/chipi/sounds.ts`）
- ちぴの絵は `public/chara/chipi/`。新しい表情シートにしたら `python3 scripts/chara_cut.py <シート> remotion/public/chara/chipi wave wink …`（名前は `script.ts` の `FACES` の順）
- 概要欄に載せるクレジットは `完成/概要欄クレジット.txt`（「VOICEVOX:ずんだもん」は必須）
- 個人情報（名前・住所、AWS のアカウント ID・メール・アクセスキー・請求情報など）は、声はピー音、画面はモザイクで必ず隠す

## 3. HyperFrames（図解・グラフ）

```bash
cd hyperframes
npm run dev       # ブラウザで見ながら編集
npm run render    # renders/ に動画ファイルを書き出す
```

- お手本は `index.html`（日本語の棒グラフ）。無料（Apache 2.0）で、人数による料金はない
- 使い方の情報を HeyGen 社に送る設定は止めてある（2026-12-06）。状態は `npx hyperframes telemetry status` で見られる

## 別の Mac で使う・作り直す

文字起こしのモデル（1.6GB）とフォントは大きいので git に入れていない。次のコマンドで取り直せる。

```bash
./setup.sh
```

## 注意

- `npm audit` で Remotion の部品（ws）に注意が出るが、自分の Mac の中だけで動かすので実害はない。`npm audit fix --force` は Remotion を古い版に戻して壊すので実行しない
- Remotion・HyperFrames は初回の書き出し時に、描画用の Chrome（画面なしの版、約200MB）を自動で取ってくる
