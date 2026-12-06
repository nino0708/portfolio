// ちぴのセリフ・編集者のツッコミ・小さな注釈のテロップ
import type React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { japaneseFont } from "../fonts";

export const CHIPI_COLOR = "#5BC8F5";
export const TSUKKOMI_COLOR = "#FFE14D";
export const NAVY = "#10264A";

// 二重ぶちの文字。HTML の文字のふち（-webkit-text-stroke）は角がトゲトゲになるので、
// 角を丸くできる SVG で「外側のふち」と「内側のふち＋文字」を2枚重ねて描く
export const Outlined: React.FC<{
  text: string;
  fontSize: number;
  fill: string;
  inner: string;
  innerWidth: number;
  outer: string;
  outerWidth: number;
  width: number;
  anchor: "middle" | "end";
}> = ({ text, fontSize, fill, inner, innerWidth, outer, outerWidth, width, anchor }) => {
  const rows = text.split("\n");
  const lineHeight = fontSize * 1.25;
  const pad = innerWidth + outerWidth;
  const x = anchor === "middle" ? width / 2 : width - pad;
  const layer = (color: string, stroke: string, strokeWidth: number) => (
    <text
      x={x}
      y={pad}
      textAnchor={anchor}
      fontFamily={japaneseFont}
      fontWeight={900}
      fontSize={fontSize}
      fill={color}
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {rows.map((row, i) => (
        <tspan key={i} x={x} dy={i === 0 ? fontSize : lineHeight}>
          {row}
        </tspan>
      ))}
    </text>
  );
  return (
    <svg width={width} height={lineHeight * rows.length + pad * 2} style={{ overflow: "visible", display: "block" }}>
      {outerWidth > 0 && layer(outer, outer, pad * 2)}
      {layer(fill, inner, innerWidth * 2)}
    </svg>
  );
};

// ちぴのセリフ: 水色の文字＋白い太ふち＋紺の細ふち（見本の A 案を本人が選択）
export const SerifuTelop: React.FC<{ text: string }> = ({ text }) => (
  <div style={{ position: "absolute", left: 0, right: 0, bottom: 40 }}>
    <Outlined text={text} fontSize={80} fill={CHIPI_COLOR} inner="#FFFFFF" innerWidth={12} outer={NAVY} outerWidth={5} width={1920} anchor="middle" />
  </div>
);

// ツッコミ: 右上寄りに少し傾けて出し、出た瞬間にポンと大きくなって0.3秒ほど揺れる
// （真ん中の高さだと図やタイトルに重なって読めなくなるので、図の上の帯に出す）
export const TsukkomiTelop: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 12, stiffness: 220 } });
  const shakeFrames = Math.round(fps * 0.3);
  const shake = frame < shakeFrames ? Math.sin(frame * 2.2) * interpolate(frame, [0, shakeFrames], [5, 0]) : 0;
  return (
    <div
      style={{
        position: "absolute",
        right: 100,
        top: 96,
        width: 1100,
        transform: `rotate(${-5 + shake}deg) scale(${interpolate(pop, [0, 1], [0.3, 1])})`,
        transformOrigin: "right center",
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
        gap: 6,
      }}
    >
      <div
        style={{
          fontFamily: japaneseFont,
          fontWeight: 900,
          fontSize: 30,
          color: "#FFFFFF",
          background: NAVY,
          borderRadius: 999,
          padding: "4px 18px",
          marginRight: 12,
        }}
      >
        編集
      </div>
      <Outlined text={text} fontSize={64} fill={TSUKKOMI_COLOR} inner={NAVY} innerWidth={9} outer={NAVY} outerWidth={0} width={1100} anchor="end" />
    </div>
  );
};

export const NoteTelop: React.FC<{ text: string }> = ({ text }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top: 700 }}>
    <Outlined text={text} fontSize={36} fill={NAVY} inner="#FFFFFF" innerWidth={6} outer="#FFFFFF" outerWidth={0} width={1920} anchor="middle" />
  </div>
);
