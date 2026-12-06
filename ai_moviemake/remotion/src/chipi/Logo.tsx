// 仮ロゴ: 右上に小さく（画面幅の約12% = 230px）。本物のロゴができたらここを差し替える
import type React from "react";
import { japaneseFont } from "../fonts";
import { CHIPI_COLOR, NAVY } from "./telop";

export const ChannelLogo: React.FC = () => (
  <div
    style={{
      position: "absolute",
      top: 30,
      right: 36,
      width: 230,
      textAlign: "center",
      background: NAVY,
      color: "#FFFFFF",
      fontFamily: japaneseFont,
      fontWeight: 900,
      fontSize: 29,
      letterSpacing: 1,
      borderRadius: 999,
      padding: "9px 0 11px",
      border: "4px solid #FFFFFF",
      opacity: 0.94,
    }}
  >
    <span style={{ color: CHIPI_COLOR }}>ちぴ</span>チャンネル
  </div>
);
