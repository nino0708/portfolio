// 見出し: 「ジャン！」と一緒に真ん中にドンと出るカードと、その雑学の間ずっと左上に出る札
import type React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { japaneseFont } from "../fonts";
import { CHIPI_COLOR, NAVY } from "./telop";

// 「雑学① キリンの首」→ ["雑学①", "キリンの首"]
const splitHeading = (text: string) => {
  const at = text.indexOf(" ");
  return at < 0 ? ["", text] : [text.slice(0, at), text.slice(at + 1)];
};

export const HeadingCard: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 11, stiffness: 200 } });
  const [label, title] = splitHeading(text);
  return (
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div
        style={{
          transform: `rotate(-3deg) scale(${interpolate(pop, [0, 1], [0.2, 1])})`,
          background: "#FFFFFF",
          border: `12px solid ${NAVY}`,
          borderRadius: 40,
          padding: "36px 90px 48px",
          boxShadow: `14px 14px 0 ${NAVY}`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 18,
          fontFamily: japaneseFont,
          fontWeight: 900,
        }}
      >
        {label && (
          <div style={{ background: CHIPI_COLOR, color: "#FFFFFF", fontSize: 60, borderRadius: 999, padding: "4px 40px" }}>
            {label}
          </div>
        )}
        <div style={{ color: NAVY, fontSize: 130, lineHeight: 1.1 }}>{title}</div>
      </div>
    </div>
  );
};

export const SceneLabel: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const slide = spring({ frame, fps, config: { damping: 16, stiffness: 160 } });
  return (
    <div
      style={{
        position: "absolute",
        left: 44,
        top: 36,
        transform: `translateX(${interpolate(slide, [0, 1], [-700, 0])}px)`,
        background: NAVY,
        color: "#FFFFFF",
        fontFamily: japaneseFont,
        fontWeight: 900,
        fontSize: 46,
        borderRadius: 18,
        padding: "8px 30px",
        borderLeft: `14px solid ${CHIPI_COLOR}`,
      }}
    >
      {text}
    </div>
  );
};
