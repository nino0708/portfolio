// お試し雑学動画の台本。セリフ・ツッコミを直すときはここだけ書き換える。
// text の \n はテロップの改行。声の読みを変えたいときは yomi に書く（画面には出ない）。
// このファイルは node のスクリプトからも読むので、Remotion を import しない。

// reveal: このセリフの頭で図の答えを出し、驚きの効果音を鳴らす
export type Line = { id: string; text: string; yomi?: string; tsukkomi?: string; note?: string; reveal?: boolean };
export type Visual = "title" | "giraffe" | "panda" | "qr" | "ending";
export type Scene = { id: string; heading?: string; visual: Visual; lines: Line[] };

// ずんだもん（ノーマル）。規約: 概要欄などに「VOICEVOX:ずんだもん」と書く
export const CHIPI_SPEAKER_ID = 3;
export const SPEED_SCALE = 1.15;

export const SCENES: Scene[] = [
  {
    id: "op",
    visual: "title",
    lines: [
      // ひらがなの「ちぴ」は「チ／ピ」と分かれて読まれるので、読みはカタカナにする
      { id: "op1", text: "どうも、ちぴです！", yomi: "どうも、チピです！" },
      { id: "op2", text: "今日は、明日だれかに\n話したくなる雑学を、3つ紹介します！", tsukkomi: "話す相手、いる？" },
    ],
  },
  {
    id: "giraffe",
    heading: "雑学① キリンの首",
    visual: "giraffe",
    lines: [
      { id: "giraffe1", text: "キリンの首の骨って、\n何個あると思いますか？" },
      { id: "giraffe2", text: "正解は、人間と同じ7個！", reveal: true },
      { id: "giraffe3", text: "1個1個が、とっても長いんです", tsukkomi: "ちぴの話も1個1個が長い" },
    ],
  },
  {
    id: "panda",
    heading: "雑学② パンダの赤ちゃん",
    visual: "panda",
    lines: [
      { id: "panda1", text: "パンダの赤ちゃんは、生まれたとき" },
      { id: "panda2", text: "お母さんの約900分の1の\n重さしかありません" },
      {
        id: "panda3",
        text: "だいたい、スマホ1台くらいです",
        tsukkomi: "たとえがITの人",
        note: "※生まれたときは約100〜200グラム",
      },
    ],
  },
  {
    id: "qr",
    heading: "雑学③ QRコード",
    visual: "qr",
    lines: [
      { id: "qr1", text: "QRコードは、1994年に\n日本の会社が作りました" },
      { id: "qr2", text: "もともとは、車の部品を\n管理するためのものなんです" },
      { id: "qr3", text: "特許はあるけど、\n使用料を取らないことにしたので" },
      { id: "qr4", text: "だれでも無料で使えるんです", tsukkomi: "急にちゃんとしてる" },
    ],
  },
  {
    id: "ed",
    visual: "ending",
    lines: [
      { id: "ed1", text: "以上、ちぴチャンネルでした！", yomi: "以上、チピチャンネルでした！" },
      { id: "ed2", text: "チャンネル登録、\nよろしくお願いします！", tsukkomi: "してあげてください（切実）" },
    ],
  },
];
