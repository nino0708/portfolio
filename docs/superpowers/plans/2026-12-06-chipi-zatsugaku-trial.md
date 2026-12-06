# ちぴチャンネル お試し雑学動画 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** VOICEVOX の声と東海オンエア風のテロップ・ツッコミで、1分前後の雑学お試し動画を Remotion で作り、`ai_moviemake/完成/` に 1920×1080 の MP4 で書き出す。

**Architecture:** 台本を `script.ts` の1か所にデータで持ち、VOICEVOX でセリフごとの wav を作って長さを `timings.json` に保存する。純粋関数 `buildTimeline` が台本と長さから全要素のフレーム位置を決め、Remotion の部品（セリフ・ツッコミ・見出し・アバター・図・ロゴ・音）がそれに従って並ぶ。本人が選ぶ3点（声・テロップの見た目・効果音/BGM）はタスクの中で本人確認を挟む。

**Tech Stack:** Remotion 4.0.548（React 19, `@remotion/google-fonts` の Noto Sans JP）、VOICEVOX ENGINE 0.26.2（macOS arm64、`http://127.0.0.1:50021`）、Node 24（`node --test` で .ts を直接実行）、7-Zip（Homebrew `sevenzip`）、FFmpeg 8。

**Spec:** `docs/superpowers/specs/2026-12-06-chipi-zatsugaku-trial-design.md`

## Global Constraints

- 出力: `ai_moviemake/完成/ちぴチャンネル_雑学お試し.mp4`、1920×1080、30fps、H.264、長さ 50〜75 秒
- コンポジション名 `ChipiZatsugaku`、コードは `ai_moviemake/remotion/src/chipi/`、音・生成物は `ai_moviemake/remotion/public/chipi/`（git に入れない）
- フォントは Noto Sans JP（`remotion/src/fonts.ts` の `japaneseFont`）
- ちぴのセリフは水色、ツッコミは別の色（黄色系が第一候補）。ツッコミに声は付けない
- セリフのテロップ: 文字高さ約 80px、1 行 18 文字以内、2 行まで。ツッコミ: 14 文字以内
- ツッコミはセリフ終了の 0.2 秒後に出す（仕様の 0.1〜0.3 秒の中央）
- 声の速さ `speedScale` 1.15（仕様の 1.1〜1.2 の中央）
- ロゴ: 右上、幅は画面の約 12%（約 230px）、テキスト「ちぴチャンネル」
- 東海オンエアの素材・ネットの画像は使わない。図は図形で作るオリジナルのみ
- 「素材」フォルダは読むだけ。ダウンロードはファイルごとに名前・出どころ・規約を本人に見せて了解を得てから
- VOICEVOX キャラクターの規約は本人が読んで同意する。クレジットは「VOICEVOX:キャラクター名」
- 管理者パスワード・Mac の設定変更が要る場面では止まって本人に聞く

## Review Focus

- VOICEVOX の読み間違い（「QR」「1994年」「900分の1」「1個1個」など）→ 表示と別に読みを指定できる `yomi` で直せること。Task 3 で全セリフを本人が聞いて確認する
- テロップのはみ出し（長いセリフ）→ 1 行 18 文字・2 行・ツッコミ 14 文字を超える台本はテストで落ちる（Task 2）
- ツッコミが次の場面の見出しに重なる・場面をまたぐ → ツッコミの表示は必ずその場面の中に収まる（Task 2 のテスト）
- 声とテロップのずれ → セリフのテロップは対応する wav の再生区間と同じフレームに出る（Task 2 のテスト）
- 日本語の文字化け（豆腐）や BGM が声より大きい → 書き出し後のフレーム目視と、本人の試聴で確認（Task 6・7）

---

### Task 1: VOICEVOX を入れて、ちぴ役の声を選ぶ

**Files:**
- Create: `ai_moviemake/remotion/scripts/voicevox.ts`
- Create: `ai_moviemake/remotion/scripts/voice-samples.ts`
- Modify: `ai_moviemake/.gitignore`（`tools/` を追加）

**Interfaces:**
- Produces: `ENGINE_URL = "http://127.0.0.1:50021"`、`listSpeakers(): Promise<Speaker[]>`（`Speaker = { name: string; speaker_uuid: string; styles: { id: number; name: string }[] }`）、`speakerPolicy(uuid: string): Promise<string>`（`/speaker_info` の `policy`）、`synthesize(text: string, speaker: number, speedScale: number): Promise<Uint8Array>`（`/audio_query` → `/synthesis`、wav のバイト列）。エンジンに繋がらないときは「VOICEVOX エンジンが起動していません」を含む Error を投げる。

- [ ] **Step 1: 7-Zip とエンジンを入れる**

```bash
brew install sevenzip
mkdir -p ~/portfolio/ai_moviemake/tools && cd ~/portfolio/ai_moviemake/tools
curl -L --fail -o vv.7z.001 https://github.com/VOICEVOX/voicevox_engine/releases/download/0.26.2/voicevox_engine-macos-arm64-0.26.2.7z.001
7zz x vv.7z.001 && rm vv.7z.001
```

ダウンロード前に本人へ「ファイル名・公式 GitHub・約 1.9GB」を伝える（承認済みの設計の範囲）。`tools/` を `.gitignore` に追加。

- [ ] **Step 2: エンジンを起動して確認**

Run: 展開先の `run` を `--host 127.0.0.1 --port 50021` でバックグラウンド起動し、`curl -s http://127.0.0.1:50021/version`
Expected: `"0.26.2"`。Mac のセキュリティ警告が出たら止まって本人に聞く（勝手に許可しない）。

- [ ] **Step 3: `scripts/voicevox.ts` と `scripts/voice-samples.ts` を書く**

`voice-samples.ts` は全キャラクターの最初のスタイル（「ノーマル」優先）で「どうも、ちぴです！今日は、明日だれかに話したくなる雑学を、3つ紹介します！」を `speedScale` 1.15 で読み、`ai_moviemake/samples/voices/<番号>_<キャラ名>.wav` に保存し、キャラ名と style id の一覧を出す。

- [ ] **Step 4: 動かして確認**

Run: `cd ai_moviemake/remotion && node scripts/voice-samples.ts`
Expected: wav が 1 つ以上でき、`ffprobe` で長さ 3〜10 秒。

- [ ] **Step 5: 本人に選んでもらう（確認ポイント）**

候補を 5〜6 人に絞って SendUserFile で渡し、選ばれたキャラの規約（`speakerPolicy`）を本人に見せて同意をもらう。選ばれた style id を Task 2 の `CHIPI_SPEAKER_ID` に入れる。

- [ ] **Step 6: Commit**

```bash
git add ai_moviemake/.gitignore ai_moviemake/remotion/scripts
git commit -m "ai_moviemake: VOICEVOX の呼び出しと声サンプル作成"
```

### Task 2: 台本データとタイムライン計算

**Files:**
- Create: `ai_moviemake/remotion/src/chipi/script.ts`
- Create: `ai_moviemake/remotion/src/chipi/timeline.ts`
- Test: `ai_moviemake/remotion/src/chipi/script.test.ts`, `ai_moviemake/remotion/src/chipi/timeline.test.ts`
- Modify: `ai_moviemake/remotion/tsconfig.json`（`"allowImportingTsExtensions": true` を追加。テストと node 用スクリプトは `.ts` 付きで import する）

**Interfaces:**
- Produces (`script.ts`、Remotion を import しない純データ):
  - `type Line = { id: string; text: string; yomi?: string; tsukkomi?: string; note?: string }`（`text` の `\n` はテロップの改行。`yomi` は声用の読み）
  - `type Visual = "title" | "giraffe" | "panda" | "qr" | "ending"`
  - `type Scene = { id: string; heading?: string; visual: Visual; lines: Line[] }`
  - `SCENES: Scene[]`、`CHIPI_SPEAKER_ID: number`、`SPEED_SCALE = 1.15`
- Produces (`timeline.ts`、純関数):
  - `type Durations = Record<string, number>`（line id → 秒）
  - `type TimedLine = Line & { from: number; durationInFrames: number; tsukkomiFrom?: number; tsukkomiDurationInFrames?: number }`
  - `type TimedScene = { scene: Scene; from: number; durationInFrames: number; headingFrom?: number; lines: TimedLine[] }`
  - `buildTimeline(scenes: Scene[], durations: Durations, fps: number): { scenes: TimedScene[]; totalFrames: number; bgmEndFrame: number }`
  - 定数: `HEADING_SEC = 1.5`、`GAP_SEC = 0.25`、`TSUKKOMI_DELAY_SEC = 0.2`、`TSUKKOMI_SEC = 1.6`、`TAIL_SEC = 1.0`

台本（`SCENES` の中身。文言はこのとおり。`id` は場面 id ＋連番）:

| scene id | heading | visual | line id: text（`\n` 改行） | tsukkomi | note |
|---|---|---|---|---|---|
| op | ― | title | op1: どうも、ちぴです！ | | |
| | | | op2: 今日は、明日だれかに\n話したくなる雑学を、3つ紹介します！ | 話す相手、いる？ | |
| giraffe | 雑学① キリンの首 | giraffe | giraffe1: キリンの首の骨って、\n何個あると思いますか？ | | |
| | | | giraffe2: 正解は、人間と同じ7個！ | | |
| | | | giraffe3: 1個1個が、とっても長いんです | ちぴの話も1個1個が長い | |
| panda | 雑学② パンダの赤ちゃん | panda | panda1: パンダの赤ちゃんは、生まれたとき | | |
| | | | panda2: お母さんの約900分の1の\n重さしかありません | | |
| | | | panda3: だいたい、スマホ1台くらいです | たとえがITの人 | ※生まれたときは約100〜200グラム |
| qr | 雑学③ QRコード | qr | qr1: QRコードは、1994年に\n日本の会社が作りました | | |
| | | | qr2: もともとは、車の部品を\n管理するためのものなんです | | |
| | | | qr3: 特許はあるけど、\n使用料を取らないことにしたので | | |
| | | | qr4: だれでも無料で使えるんです | 急にちゃんとしてる | |
| ed | ― | ending | ed1: 以上、ちぴチャンネルでした！ | | |
| | | | ed2: チャンネル登録、\nよろしくお願いします！ | してあげてください（切実） | |

並べ方の決まり: 見出しのある場面は `HEADING_SEC` の見出しの後にセリフ。セリフ同士は `GAP_SEC` 空ける。ツッコミ付きのセリフの次は、ツッコミが消えるまで次のセリフを始めない。最後の場面の後に `TAIL_SEC`。フレーム数は `Math.ceil(秒 * fps)`。`bgmEndFrame` は最後のツッコミの `tsukkomiFrom`（オチの直前で BGM を止める）。

- [ ] **Step 1: 失敗するテストを書く**

`script.test.ts`:
- `test("セリフは1行18文字以内・2行まで")`: 全 line の `text.split("\n")` が長さ ≤2、各行 ≤18 文字
- `test("ツッコミは14文字以内")`
- `test("line id は重複しない")`
- `test("台本は5場面・14セリフ")`

`timeline.test.ts`（fps 30、全セリフ 2.0 秒の `Durations` で）:
- `test("最初のセリフは0フレームから始まる")`: `scenes[0].lines[0].from === 0`
- `test("セリフの長さは音声の長さと同じ")`: 各 `durationInFrames === 60`
- `test("ツッコミはセリフ終了の0.2秒後")`: `tsukkomiFrom === from + durationInFrames + 6`
- `test("ツッコミは場面の中に収まる")`: `tsukkomiFrom + tsukkomiDurationInFrames <= scene.from + scene.durationInFrames`
- `test("ツッコミ中は次のセリフが始まらない")`
- `test("見出しのある場面はセリフの前に1.5秒")`: `lines[0].from - headingFrom === 45`
- `test("最後のツッコミでBGMが止まる")`: `bgmEndFrame === ed2.tsukkomiFrom`
- `test("長さが無いセリフはエラー")`: `durations` から 1 件消すと、その id を含むメッセージで throw

- [ ] **Step 2: 失敗を確認**

Run: `cd ai_moviemake/remotion && node --test src/chipi/`
Expected: FAIL（モジュールが無い）

- [ ] **Step 3: `script.ts` と `timeline.ts` を実装**（`CHIPI_SPEAKER_ID` は Task 1 で選ばれた値）

- [ ] **Step 4: テストが通ることを確認**

Run: `cd ai_moviemake/remotion && node --test src/chipi/ && npx tsc`
Expected: 全件 PASS、tsc エラーなし

- [ ] **Step 5: Commit**

```bash
git add ai_moviemake/remotion/src/chipi ai_moviemake/remotion/tsconfig.json
git commit -m "ai_moviemake: お試し雑学動画の台本とタイムライン計算"
```

### Task 3: 全セリフの声を作り、本人に聞いてもらう

**Files:**
- Create: `ai_moviemake/remotion/scripts/make-voices.ts`

**Interfaces:**
- Consumes: `synthesize`（Task 1）、`SCENES` / `CHIPI_SPEAKER_ID` / `SPEED_SCALE`（Task 2）
- Produces: `public/chipi/voice/<line id>.wav`、`public/chipi/timings.json`（`Durations` 形式、秒は wav ヘッダから計算）、確認用に全セリフをつないだ `ai_moviemake/samples/ちぴ役_全セリフ.wav`

- [ ] **Step 1: `make-voices.ts` を書く**（声には `yomi ?? text` から `\n` を除いたものを渡す）

- [ ] **Step 2: 実行して確認**

Run: `cd ai_moviemake/remotion && node scripts/make-voices.ts`
Expected: wav が 14 個、`timings.json` に 14 件、各値 0.5〜8 秒

- [ ] **Step 3: 本人に聞いてもらう（確認ポイント）**

全セリフをつないだ wav を渡し、読み間違いを聞く。間違いは `script.ts` に `yomi` を足して Step 2 をやり直す。

- [ ] **Step 4: Commit**

```bash
git add ai_moviemake/remotion/scripts/make-voices.ts ai_moviemake/remotion/src/chipi/script.ts
git commit -m "ai_moviemake: セリフの音声生成"
```

### Task 4: テロップの部品と見本 → 本人が選ぶ

**Files:**
- Create: `ai_moviemake/remotion/src/chipi/telop.tsx`
- Create: `ai_moviemake/remotion/src/chipi/TelopSamples.tsx`
- Modify: `ai_moviemake/remotion/src/Root.tsx`（`<Still id="ChipiTelopSamples" width={1920} height={1080} />` を追加）

**Interfaces:**
- Produces: `type TelopStyle = "a" | "b" | "c"`、`SerifuTelop({ text: string; style: TelopStyle })`（下中央、80px、`\n` で改行）、`TsukkomiTelop({ text: string })`（右寄り、64px、「編集」の札、出現時にポンと拡大＋0.3 秒の揺れ、`useCurrentFrame` 基準）、`NoteTelop({ text: string })`（小さな注釈、36px）、`CHIPI_COLOR = "#5BC8F5"`、`TSUKKOMI_COLOR = "#FFE14D"`、`NAVY = "#10264A"`
- 3 案: a = 水色の文字＋白い太ふち＋濃紺の細ふち / b = 白い文字＋水色の太ふち＋濃紺の細ふち / c = 白い文字＋水色の帯

- [ ] **Step 1: 部品と見本の Still を書く**（見本は a・b・c を縦に並べ、それぞれ「正解は、人間と同じ7個！」とツッコミ「ちぴの話も1個1個が長い」を表示）

- [ ] **Step 2: 書き出して確認**

Run: `cd ai_moviemake/remotion && npx tsc && npx remotion still ChipiTelopSamples ../samples/テロップ見本.png`
Expected: PNG ができ、目視で日本語が正しく出ている（豆腐なし）。さらに 1 案ずつ 390px 幅に縮小した画像でスマホでの読みやすさを確認

- [ ] **Step 3: 本人に選んでもらう（確認ポイント）**

選ばれた案を `ChipiZatsugaku` の既定にする（使わない案のコードは消す）。ツッコミの色もここで確定。

- [ ] **Step 4: Commit**

```bash
git add ai_moviemake/remotion/src
git commit -m "ai_moviemake: テロップとツッコミの部品"
```

### Task 5: 効果音と BGM を選ぶ

**Files:**
- Create: `ai_moviemake/remotion/src/chipi/sounds.ts`
- Create: `ai_moviemake/完成/概要欄クレジット.txt`

**Interfaces:**
- Produces: `SOUNDS = { heading: string; tsukkomi: string; odoroki: string; ochi: string; bgm: string }`（`public/` からの相対パス、例 `chipi/sfx/heading.mp3`）、`BGM_VOLUME = 0.12`

- [ ] **Step 1: 候補を探して本人に見せる（確認ポイント）**

効果音ラボ・DOVA-SYNDROME などで、見出し（ジャン）、ツッコミ（ピシッ系）、驚き、オチ、明るい BGM の候補を出す。各候補のファイル名・ページ URL・規約の要点を見せ、了解を得てからダウンロードする。

- [ ] **Step 2: ダウンロードして確認**

`public/chipi/sfx/`・`public/chipi/bgm/` に保存。
Run: `ffprobe` で各ファイル
Expected: 音声ストリームがあり、効果音は 3 秒以内、BGM は 30 秒以上

- [ ] **Step 3: `sounds.ts` とクレジット文案を書く**（VOICEVOX:キャラ名、BGM・効果音の出典）

- [ ] **Step 4: Commit**

```bash
git add ai_moviemake/remotion/src/chipi/sounds.ts
git commit -m "ai_moviemake: 効果音とBGMの指定"
```

（`完成/` のクレジット文案は git に入れない。動画と一緒に置く）

### Task 6: 組み立てて、途中経過を見てもらう

**Files:**
- Create: `ai_moviemake/remotion/src/chipi/ChipiZatsugaku.tsx`、`Avatar.tsx`、`Visuals.tsx`、`Heading.tsx`、`Logo.tsx`
- Modify: `ai_moviemake/remotion/src/Root.tsx`（`ChipiZatsugaku` を 1920×1080・30fps で登録。`calculateMetadata` で `staticFile("chipi/timings.json")` を読み、`buildTimeline` の `totalFrames` を長さにする）

**Interfaces:**
- Consumes: `buildTimeline`・`SCENES`（Task 2）、wav と `timings.json`（Task 3）、`SerifuTelop`・`TsukkomiTelop`・`NoteTelop`（Task 4）、`SOUNDS`・`BGM_VOLUME`（Task 5）
- Produces: `ChipiAvatar({ talking: boolean })`（水色の丸いキャラ。`talking` の間は口が約 8 回/秒で開閉し軽く弾む）、`SceneVisual({ visual: Visual })`（title: タイトル文字 / giraffe: 大きな「7」と骨 7 個の図 / panda: 大きな丸と小さな点 / qr: 大きな「1994」と QR 風の模様 / ending: ロゴと「チャンネル登録」）、`HeadingCard({ text: string })`、`ChannelLogo()`（右上・約 230px）

- [ ] **Step 1: 部品と本体を書く**

効果音の置き場所: 見出しの出現 → `heading`、ツッコミの出現 → `tsukkomi`、giraffe2 の開始 → `odoroki`、最後のツッコミ → `ochi`。BGM は 0 フレームから `bgmEndFrame` まで `BGM_VOLUME`。背景は場面ごとに明るい単色＋薄い模様。

- [ ] **Step 2: 型チェックとテスト**

Run: `cd ai_moviemake/remotion && npx tsc && node --test src/chipi/`
Expected: エラーなし・全件 PASS

- [ ] **Step 3: 途中経過を本人に見せる（確認ポイント）**

`npx remotion still ChipiZatsugaku` で各場面の代表フレームを PNG にして渡し、`npm run dev`（Remotion Studio）でブラウザでも見てもらう。直しを反映する。

- [ ] **Step 4: Commit**

```bash
git add ai_moviemake/remotion/src
git commit -m "ai_moviemake: お試し雑学動画を組み立て"
```

### Task 7: 書き出して完成フォルダに保存

**Files:**
- Modify: `ai_moviemake/README.md`（作り直し手順: エンジン起動 → `make-voices.ts` → render）
- Modify: `CLAUDE.md`（最近の経緯に 1 行）

- [ ] **Step 1: 書き出す**

Run: `cd ai_moviemake/remotion && mkdir -p ../完成 && npx remotion render ChipiZatsugaku "../完成/ちぴチャンネル_雑学お試し.mp4"`

- [ ] **Step 2: 確認**

Run: `ffprobe` で解像度・fps・コーデック・長さ、5 場面からフレームを抜き出して目視
Expected: 1920×1080、30fps、h264、50〜75 秒。日本語が正しく、ロゴが右上、テロップがはみ出していない。「素材」フォルダが変わっていない（`ls -la` が作業前と同じ）

- [ ] **Step 3: 本人に渡して最終確認（確認ポイント）**

- [ ] **Step 4: Commit と push**

```bash
git add ai_moviemake/README.md CLAUDE.md
git commit -m "ai_moviemake: お試し雑学動画の作り直し手順を記録"
git fetch origin && git diff --stat origin/main..HEAD && git push origin main
```
