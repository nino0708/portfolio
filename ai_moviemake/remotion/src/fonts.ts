// 日本語フォント Noto Sans JP（無料・商用利用可）を読み込む。
// 文字を出すところで style={{ fontFamily: japaneseFont }} と書けば使える。
import { loadFont } from "@remotion/google-fonts/NotoSansJP";

export const { fontFamily: japaneseFont } = loadFont("normal", {
  weights: ["700", "900"],
  subsets: ["japanese", "latin"],
  // 日本語フォントは細かく分割されて届くので「読み込みが多い」警告が出るが、問題ないので消しておく
  ignoreTooManyRequestsWarning: true,
});
