// お試し雑学動画の本体。台本（script.ts）と声の長さ（public/chipi/timings.json）から全体を組み立てる
import type React from "react";
import { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, type CalculateMetadataFunction } from "remotion";
import { ChipiAvatar } from "./Avatar";
import { faceAt, isTalking, soundCues, telopSpans, type Cue } from "./cues.ts";
import { HeadingCard, SceneLabel } from "./Heading";
import { ChannelLogo } from "./Logo";
import { SCENES, type Face, type Visual } from "./script.ts";
import { BGM_VOLUME, SOUNDS } from "./sounds.ts";
import { NoteTelop, SerifuTelop, TsukkomiTelop } from "./telop";
import { buildTimeline, checkedDurations, type Durations, type TimedScene, type Timings } from "./timeline.ts";
import { SceneVisual } from "./Visuals";

export const CHIPI_FPS = 30;
export type ChipiProps = { durations: Durations };

// 効果音は声より少し控えめに（ツッコミ音は元が大きいので下げる）
const SFX_VOLUME: Record<Cue["sound"], number> = { heading: 0.7, tsukkomi: 0.5, odoroki: 0.7, ochi: 0.8 };
const SFX_FRAMES = 3 * CHIPI_FPS;
// BGM を止めるときに「プツッ」と鳴らないよう、最後の数フレームだけ絞る
const BGM_FADE_FRAMES = 3;

// 明るい単色に薄い水玉。雑学ごとに色を変える
const BACKGROUND: Record<Visual, string> = {
  title: "#E3F5FF",
  giraffe: "#FFF3D1",
  panda: "#E6F7EA",
  qr: "#EEE9FF",
  ending: "#E3F5FF",
};

const SceneView: React.FC<{ ts: TimedScene; talking: boolean; face: Face; faceAge: number }> = ({ ts, talking, face, faceAge }) => {
  const frame = useCurrentFrame();
  const { scene } = ts;
  const at = (globalFrame: number) => globalFrame - ts.from;
  const firstLineFrom = at(ts.lines[0].from);
  const reveal = ts.lines.find((l) => l.reveal);
  return (
    <AbsoluteFill
      style={{
        backgroundColor: BACKGROUND[scene.visual],
        backgroundImage: "radial-gradient(rgba(16,38,74,0.08) 3px, transparent 3.5px)",
        backgroundSize: "44px 44px",
        backgroundPosition: `${frame * 0.6}px ${frame * 0.6}px`,
      }}
    >
      <Sequence from={firstLineFrom} layout="none">
        <SceneVisual visual={scene.visual} revealFrom={reveal ? at(reveal.from) - firstLineFrom : 0} />
      </Sequence>
      {scene.heading && (
        <Sequence from={firstLineFrom} layout="none">
          <SceneLabel text={scene.heading} />
        </Sequence>
      )}
      <ChipiAvatar talking={talking} face={face} faceAge={faceAge} />
      {telopSpans(ts).map(({ line, from, durationInFrames }) => (
        <Sequence key={line.id} from={at(from)} durationInFrames={durationInFrames} layout="none">
          <SerifuTelop text={line.text} />
          {line.note && <NoteTelop text={line.note} />}
        </Sequence>
      ))}
      {ts.lines.map(
        (line) =>
          line.tsukkomi && (
            <Sequence key={line.id} from={at(line.tsukkomiFrom!)} durationInFrames={line.tsukkomiDurationInFrames} layout="none">
              <TsukkomiTelop text={line.tsukkomi} />
            </Sequence>
          ),
      )}
      {scene.heading && ts.headingFrom !== undefined && (
        <Sequence from={at(ts.headingFrom)} durationInFrames={firstLineFrom - at(ts.headingFrom)} layout="none">
          <HeadingCard text={scene.heading} />
        </Sequence>
      )}
    </AbsoluteFill>
  );
};

export const ChipiZatsugaku: React.FC<ChipiProps> = ({ durations }) => {
  const frame = useCurrentFrame();
  const { scenes, bgmEndFrame } = useMemo(() => buildTimeline(SCENES, durations, CHIPI_FPS), [durations]);
  const cues = useMemo(() => soundCues(scenes), [scenes]);
  const talking = isTalking(scenes, frame);
  const { face, since } = faceAt(scenes, frame);
  return (
    <AbsoluteFill style={{ backgroundColor: "#FFFFFF" }}>
      {scenes.map((ts) => (
        <Sequence key={ts.scene.id} from={ts.from} durationInFrames={ts.durationInFrames}>
          <SceneView ts={ts} talking={talking} face={face} faceAge={frame - since} />
        </Sequence>
      ))}
      <ChannelLogo />

      {scenes.flatMap((ts) =>
        ts.lines.map((line) => (
          <Sequence key={`voice-${line.id}`} from={line.from} durationInFrames={line.durationInFrames + CHIPI_FPS} layout="none">
            <Audio src={staticFile(`chipi/voice/${line.id}.wav`)} />
          </Sequence>
        )),
      )}
      {cues.map((cue) => (
        <Sequence key={`sfx-${cue.sound}-${cue.frame}`} from={cue.frame} durationInFrames={SFX_FRAMES} layout="none">
          <Audio src={staticFile(SOUNDS[cue.sound])} volume={SFX_VOLUME[cue.sound]} />
        </Sequence>
      ))}
      <Sequence from={0} durationInFrames={bgmEndFrame} layout="none">
        <Audio
          src={staticFile(SOUNDS.bgm)}
          volume={(f) => (f < bgmEndFrame - BGM_FADE_FRAMES ? BGM_VOLUME : (BGM_VOLUME * (bgmEndFrame - f)) / BGM_FADE_FRAMES)}
        />
      </Sequence>
    </AbsoluteFill>
  );
};

// 動画の長さは声の長さで決まるので、描く前に timings.json を読んで決める
export const calculateChipiMetadata: CalculateMetadataFunction<ChipiProps> = async () => {
  const res = await fetch(staticFile("chipi/timings.json"));
  if (!res.ok) throw new Error("public/chipi/timings.json がありません（make-voices.ts を実行してください）");
  const durations = checkedDurations(SCENES, (await res.json()) as Timings);
  return { durationInFrames: buildTimeline(SCENES, durations, CHIPI_FPS).totalFrames, props: { durations } };
};
