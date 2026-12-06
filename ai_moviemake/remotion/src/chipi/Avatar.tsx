// ちぴ（chipi）のアバター。表情シートから切り出した画像を、セリフ・ツッコミに合わせて差し替える。
// 口パク用の絵は無いので、しゃべっている間はぴょこぴょこ弾んで（つぶれて伸びて）しゃべっている感じを出す。
import type React from "react";
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { Face } from "./script.ts";

// 画像の下辺の真ん中（＝体の重心の真下）を置く位置と、画像の縮尺
const FOOT_X = 235;
const FOOT_Y = 800;
const SCALE = 1.0;

export const ChipiAvatar: React.FC<{ talking: boolean; face: Face; faceAge: number }> = ({ talking, face, faceAge }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // 8フレームで1回はねる（約4回/秒）
  const hop = talking ? Math.abs(Math.sin((frame * Math.PI) / 8)) : 0;
  const squash = talking ? Math.sin((frame * Math.PI) / 4) * 0.035 : Math.sin(frame / 12) * 0.01;
  // 表情が変わった瞬間にポンと出る
  const pop = interpolate(spring({ frame: faceAge, fps, config: { damping: 10, stiffness: 240 } }), [0, 1], [0.82, 1]);
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: FOOT_X - 115 + hop * 12,
          top: FOOT_Y - 14,
          width: 230 - hop * 24,
          height: 26,
          borderRadius: "50%",
          background: "rgba(16,38,74,0.16)",
        }}
      />
      <Img
        src={staticFile(`chara/chipi/${face}.png`)}
        style={{
          position: "absolute",
          left: FOOT_X,
          bottom: 1080 - FOOT_Y,
          transform: `translateX(-50%) translateY(${-hop * 18}px) scale(${SCALE * pop * (1 - squash)}, ${SCALE * pop * (1 + squash)})`,
          transformOrigin: "bottom center",
        }}
      />
    </>
  );
};
