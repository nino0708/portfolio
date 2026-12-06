// お試し雑学動画の台本。セリフ・ツッコミを直すときはここだけ書き換える。
// text の \n はテロップの改行。声の読みを変えたいときは yomi に書く（画面には出ない）。
// このファイルは node のスクリプトからも読むので、Remotion を import しない。

// ちぴ（chipi）の表情。画像は public/chara/chipi/<名前>.png（表情シートから scripts/chara_cut.py で切り出し）
export const FACES = ["wave", "wink", "laugh", "love", "book", "surprise", "think", "sleep", "fire", "cry"] as const;
export type Face = (typeof FACES)[number];

// face: しゃべるときの表情 / reaction: ツッコミを受けたときの表情（次のセリフまで続く）
// reveal: このセリフの頭で図の答えを出し、驚きの効果音を鳴らす
export type Line = {
  id: string;
  text: string;
  yomi?: string;
  face?: Face;
  tsukkomi?: string;
  reaction?: Face;
  note?: string;
  reveal?: boolean;
};
export type Visual = "title" | "giraffe" | "panda" | "qr" | "ending";

// 声に読ませる文（yomi があればそれ、無ければテロップの文から改行を抜いたもの）
export function voiceText(line: Line): string {
  return line.yomi ?? line.text.replace(/\n/g, "");
}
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
      { id: "op1", text: "どうも、ちぴです！", yomi: "どうも、チピです！", face: "wave" },
      { id: "op2", text: "今日は、明日だれかに\n話したくなる雑学を、3つ紹介します！", face: "fire", tsukkomi: "話す相手、いる？", reaction: "cry" },
    ],
  },
  {
    id: "giraffe",
    heading: "雑学① キリンの首",
    visual: "giraffe",
    lines: [
      { id: "giraffe1", text: "キリンの首の骨って、\n何個あると思いますか？", face: "think" },
      { id: "giraffe2", text: "正解は、人間と同じ7個！", face: "surprise", reveal: true },
      { id: "giraffe3", text: "1個1個が、とっても長いんです", face: "wink", tsukkomi: "ちぴの話も1個1個が長い", reaction: "cry" },
    ],
  },
  {
    id: "panda",
    heading: "雑学② パンダの赤ちゃん",
    visual: "panda",
    lines: [
      { id: "panda1", text: "パンダの赤ちゃんは、生まれたとき", face: "book" },
      { id: "panda2", text: "お母さんの約900分の1の\n重さしかありません", face: "surprise" },
      {
        id: "panda3",
        text: "だいたい、スマホ1台くらいです",
        face: "wink",
        tsukkomi: "たとえがITの人",
        reaction: "laugh",
        note: "※生まれたときは約100〜200グラム",
      },
    ],
  },
  {
    id: "qr",
    heading: "雑学③ QRコード",
    visual: "qr",
    lines: [
      { id: "qr1", text: "QRコードは、1994年に\n日本の会社が作りました", face: "book" },
      { id: "qr2", text: "もともとは、車の部品を\n管理するためのものなんです", face: "love" },
      { id: "qr3", text: "特許はあるけど、\n使用料を取らないことにしたので", face: "fire" },
      { id: "qr4", text: "だれでも無料で使えるんです", face: "wink", tsukkomi: "急にちゃんとしてる", reaction: "laugh" },
    ],
  },
  {
    id: "ed",
    visual: "ending",
    lines: [
      { id: "ed1", text: "以上、ちぴチャンネルでした！", yomi: "以上、チピチャンネルでした！", face: "wave" },
      { id: "ed2", text: "チャンネル登録、\nよろしくお願いします！", face: "love", tsukkomi: "してあげてください（切実）", reaction: "cry" },
    ],
  },
];
