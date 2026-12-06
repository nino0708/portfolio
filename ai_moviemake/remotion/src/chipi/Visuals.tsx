// 場面ごとの図。ネットの画像は使わず、図形と文字だけで描く
// revealFrom: 答えを出すフレーム（この部品の中での番号）。それまでは「？」を出す
import type React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { japaneseFont } from "../fonts";
import type { Visual } from "./script.ts";
import { CHIPI_COLOR, NAVY, Outlined } from "./telop";

const Area: React.FC<{ children: React.ReactNode; gap?: number; column?: boolean }> = ({ children, gap = 60, column }) => (
  <div
    style={{
      position: "absolute",
      left: 420,
      top: 300,
      width: 1080,
      height: 410,
      display: "flex",
      flexDirection: column ? "column" : "row",
      alignItems: "center",
      justifyContent: "center",
      gap,
      fontFamily: japaneseFont,
      fontWeight: 900,
      color: NAVY,
      whiteSpace: "nowrap",
    }}
  >
    {children}
  </div>
);

const usePop = (delay = 0) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping: 12, stiffness: 180 } });
};

const Title: React.FC = () => {
  const pop = usePop();
  return (
    <Area column gap={0}>
      <Outlined text="明日だれかに話したくなる" fontSize={66} fill={NAVY} inner="#FFFFFF" innerWidth={10} outer={NAVY} outerWidth={0} width={1080} anchor="middle" />
      <div style={{ transform: `scale(${pop})` }}>
        <Outlined text="雑学 3つ" fontSize={200} fill={CHIPI_COLOR} inner="#FFFFFF" innerWidth={16} outer={NAVY} outerWidth={7} width={1080} anchor="middle" />
      </div>
    </Area>
  );
};

const Giraffe: React.FC<{ revealFrom: number }> = ({ revealFrom }) => {
  const frame = useCurrentFrame();
  const revealed = frame >= revealFrom;
  const pop = usePop(revealed ? revealFrom : 0);
  if (!revealed) {
    return (
      <Area>
        <div style={{ transform: `rotate(${Math.sin(frame / 6) * 6}deg) scale(${pop})` }}>
          <Outlined text="？" fontSize={290} fill={CHIPI_COLOR} inner="#FFFFFF" innerWidth={16} outer={NAVY} outerWidth={7} width={340} anchor="middle" />
        </div>
      </Area>
    );
  }
  return (
    <Area gap={90}>
      <div style={{ display: "flex", alignItems: "flex-end", transform: `scale(${pop})` }}>
        <Outlined text="7" fontSize={290} fill={CHIPI_COLOR} inner="#FFFFFF" innerWidth={16} outer={NAVY} outerWidth={7} width={210} anchor="middle" />
        <div style={{ fontSize: 96, marginBottom: 56 }}>個</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {Array.from({ length: 7 }, (_, i) => (
          <Bone key={i} n={i + 1} delay={revealFrom + i * 3} />
        ))}
      </div>
    </Area>
  );
};

// 首の骨1個（番号つき）
const Bone: React.FC<{ n: number; delay: number }> = ({ n, delay }) => {
  const pop = usePop(delay);
  return (
    <div
      style={{
        width: 170,
        height: 46,
        borderRadius: 23,
        background: "#FFFDF4",
        border: `6px solid ${NAVY}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 30,
        transform: `scaleX(${pop})`,
      }}
    >
      {n}
    </div>
  );
};

const Panda: React.FC = () => {
  const frame = useCurrentFrame();
  const mom = usePop();
  const baby = usePop(8);
  const ring = 1 + (frame % 30) / 12;
  return (
    <Area gap={44}>
      <div style={{ position: "relative", width: 340, height: 358, transform: `scale(${mom})` }}>
        <div style={{ position: "absolute", left: 16, top: 0, width: 96, height: 96, borderRadius: "50%", background: NAVY }} />
        <div style={{ position: "absolute", right: 16, top: 0, width: 96, height: 96, borderRadius: "50%", background: NAVY }} />
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 18,
            width: 340,
            height: 340,
            borderRadius: "50%",
            background: "#FFFFFF",
            border: `10px solid ${NAVY}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 54,
          }}
        >
          お母さん
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", transform: `scale(${baby})` }}>
        <div style={{ fontSize: 56 }}>約</div>
        <div style={{ fontSize: 88, lineHeight: 1 }}>900分の1</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26, transform: `scale(${baby})` }}>
        <div style={{ position: "relative", width: 20, height: 20 }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "50%",
              border: `4px solid ${CHIPI_COLOR}`,
              transform: `scale(${ring * 2})`,
              opacity: interpolate(ring, [1, 3.5], [1, 0]),
            }}
          />
          <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "#FF9EB5", border: `4px solid ${NAVY}` }} />
        </div>
        <div style={{ fontSize: 40 }}>赤ちゃん</div>
      </div>
    </Area>
  );
};

// QRコード風の模様（本物のQRではない。毎回同じ形になるよう計算で決める）
const QR_CELLS = 25;
const finder = (x: number, y: number) => {
  for (const [ox, oy] of [[0, 0], [QR_CELLS - 7, 0], [0, QR_CELLS - 7]]) {
    const dx = x - ox;
    const dy = y - oy;
    if (dx < 0 || dy < 0 || dx > 6 || dy > 6) continue;
    const ring = Math.max(Math.abs(dx - 3), Math.abs(dy - 3));
    return ring !== 2;
  }
  return null;
};
const isDark = (x: number, y: number) => finder(x, y) ?? (x * 31 + y * 17 + x * y * 7) % 5 < 2;

const Qr: React.FC = () => {
  const frame = useCurrentFrame();
  const pop = usePop();
  const sweep = frame * 2.2; // 左上から斜めに模様が現れる
  const cell = 14;
  return (
    <Area gap={80}>
      <div style={{ display: "flex", alignItems: "flex-end", transform: `scale(${pop})` }}>
        <Outlined text="1994" fontSize={210} fill={NAVY} inner="#FFFFFF" innerWidth={14} outer={NAVY} outerWidth={0} width={520} anchor="middle" />
        <div style={{ fontSize: 90, marginBottom: 40 }}>年</div>
      </div>
      <div style={{ background: "#FFFFFF", border: `8px solid ${NAVY}`, borderRadius: 20, padding: 22 }}>
        <svg width={QR_CELLS * cell} height={QR_CELLS * cell}>
          {Array.from({ length: QR_CELLS * QR_CELLS }, (_, i) => {
            const x = i % QR_CELLS;
            const y = Math.floor(i / QR_CELLS);
            if (!isDark(x, y) || x + y > sweep) return null;
            return <rect key={i} x={x * cell} y={y * cell} width={cell} height={cell} fill={NAVY} />;
          })}
        </svg>
      </div>
    </Area>
  );
};

const Ending: React.FC = () => {
  const frame = useCurrentFrame();
  const pop = usePop();
  const button = usePop(10);
  return (
    <Area column gap={40}>
      <div style={{ transform: `scale(${pop})` }}>
        <Outlined text="ちぴチャンネル" fontSize={150} fill={CHIPI_COLOR} inner="#FFFFFF" innerWidth={14} outer={NAVY} outerWidth={6} width={1080} anchor="middle" />
      </div>
      <div
        style={{
          transform: `scale(${button * (1 + Math.sin(frame / 5) * 0.04)})`,
          background: "#FF3D3D",
          color: "#FFFFFF",
          fontSize: 72,
          borderRadius: 999,
          padding: "14px 70px 20px",
          border: `8px solid ${NAVY}`,
          boxShadow: `10px 10px 0 ${NAVY}`,
        }}
      >
        チャンネル登録
      </div>
    </Area>
  );
};

export const SceneVisual: React.FC<{ visual: Visual; revealFrom?: number }> = ({ visual, revealFrom = 0 }) => {
  switch (visual) {
    case "title":
      return <Title />;
    case "giraffe":
      return <Giraffe revealFrom={revealFrom} />;
    case "panda":
      return <Panda />;
    case "qr":
      return <Qr />;
    case "ending":
      return <Ending />;
  }
};
