// ちぴのアバター: 水色の丸いオリジナルキャラ。しゃべっている間は口がパクパクして軽く弾む
import type React from "react";
import { useCurrentFrame } from "remotion";
import { CHIPI_COLOR, NAVY } from "./telop";

export const ChipiAvatar: React.FC<{ talking: boolean }> = ({ talking }) => {
  const frame = useCurrentFrame();
  // 30fps で2フレームごとに開閉 → 約8回/秒
  const mouthOpen = talking && Math.floor(frame / 2) % 2 === 0;
  const bounce = talking ? Math.abs(Math.sin((frame * Math.PI) / 8)) * 14 : 0;
  const breathe = 1 + Math.sin(frame / 12) * 0.012;
  return (
    <div style={{ position: "absolute", left: 90, top: 470, width: 280, height: 320 }}>
      <svg width={280} height={320} style={{ position: "absolute", left: 0, top: 0 }}>
        <ellipse cx={140} cy={306} rx={95 - bounce} ry={11} fill="rgba(16,38,74,0.15)" />
      </svg>
      <svg
        width={280}
        height={300}
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          transform: `translateY(${-bounce}px) scale(${breathe})`,
          transformOrigin: "center bottom",
        }}
      >
        <path d="M140 46 C 128 14, 162 2, 170 22" stroke={NAVY} strokeWidth={7} fill="none" strokeLinecap="round" />
        <circle cx={140} cy={170} r={122} fill={CHIPI_COLOR} stroke={NAVY} strokeWidth={8} />
        <ellipse cx={96} cy={112} rx={30} ry={15} fill="rgba(255,255,255,0.55)" transform="rotate(-28 96 112)" />
        <ellipse cx={100} cy={160} rx={13} ry={20} fill={NAVY} />
        <ellipse cx={180} cy={160} rx={13} ry={20} fill={NAVY} />
        <circle cx={104} cy={152} r={5} fill="#FFFFFF" />
        <circle cx={184} cy={152} r={5} fill="#FFFFFF" />
        <ellipse cx={74} cy={202} rx={20} ry={11} fill="#FF9EB5" opacity={0.75} />
        <ellipse cx={206} cy={202} rx={20} ry={11} fill="#FF9EB5" opacity={0.75} />
        {mouthOpen ? (
          <g>
            <ellipse cx={140} cy={214} rx={24} ry={20} fill={NAVY} />
            <ellipse cx={140} cy={224} rx={13} ry={7} fill="#FF6F8E" />
          </g>
        ) : (
          <path d="M116 208 Q140 228 164 208" stroke={NAVY} strokeWidth={7} fill="none" strokeLinecap="round" />
        )}
      </svg>
    </div>
  );
};
