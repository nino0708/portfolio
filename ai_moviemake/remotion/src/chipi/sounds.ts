// 効果音と BGM（public/ からの相対パス）。ファイルは git に入れていないので、
// 無い場合は下の出典ページからダウンロードして public/chipi/ に同じ名前で置く。
//   heading  … 効果音ラボ「ジャン！」             https://soundeffect-lab.info/sound/anime/
//   tsukkomi … 効果音ラボ「ビシッとツッコミ1」
//   odoroki  … 効果音ラボ「クイズ正解1」
//   ochi     … 効果音ラボ「ちゃんちゃん♪1」
//   bgm      … OpenTracks「かえるのピアノ」こおろぎ（トラック1）  https://dova-s.jp/bgm/detail/568
export const SOUNDS = {
  heading: "chipi/sfx/heading.mp3",
  tsukkomi: "chipi/sfx/tsukkomi.mp3",
  odoroki: "chipi/sfx/odoroki.mp3",
  ochi: "chipi/sfx/ochi.mp3",
  bgm: "chipi/bgm/bgm.mp3",
};

// 声が聞き取りやすいよう、BGM はかなり小さめ
export const BGM_VOLUME = 0.12;
