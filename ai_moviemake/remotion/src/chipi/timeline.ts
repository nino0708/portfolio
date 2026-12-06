// 台本と声の長さから、見出し・セリフ・ツッコミを出すフレームを決める（Remotion を import しない純粋な計算）
import { voiceText, type Line, type Scene } from "./script.ts";

export type Durations = Record<string, number>; // line id → 声の長さ（秒）
// make-voices.ts が書く timings.json の中身。声を作ったときの文も残し、台本だけ直されたのに気づけるようにする
export type Timings = Record<string, { sec: number; voice: string }>;
export type TimedLine = Line & {
  from: number;
  durationInFrames: number;
  tsukkomiFrom?: number;
  tsukkomiDurationInFrames?: number;
};
export type TimedScene = { scene: Scene; from: number; durationInFrames: number; headingFrom?: number; lines: TimedLine[] };

export const HEADING_SEC = 1.5;
export const GAP_SEC = 0.25;
export const TSUKKOMI_DELAY_SEC = 0.2;
export const TSUKKOMI_SEC = 1.6;
export const TAIL_SEC = 1.0;

export function checkedDurations(scenes: Scene[], timings: Timings): Durations {
  const durations: Durations = {};
  for (const line of scenes.flatMap((s) => s.lines)) {
    const t = timings[line.id];
    if (!t) throw new Error(`セリフ ${line.id} の声がありません（make-voices.ts を実行してください）`);
    if (t.voice !== voiceText(line)) {
      throw new Error(`セリフ ${line.id} が声を作ったあとに書き換えられています（make-voices.ts を実行してください）`);
    }
    durations[line.id] = t.sec;
  }
  return durations;
}

// 0.2 * 30 が 6.000000000000001 になるような小数の誤差で1フレーム増えないようにする
const frames = (sec: number, fps: number) => Math.ceil(sec * fps - 1e-6);

export function buildTimeline(
  scenes: Scene[],
  durations: Durations,
  fps: number,
): { scenes: TimedScene[]; totalFrames: number; bgmEndFrame: number } {
  const timed: TimedScene[] = [];
  let cursor = 0;
  for (const [si, scene] of scenes.entries()) {
    const from = cursor;
    const headingFrom = scene.heading ? cursor : undefined;
    if (scene.heading) cursor += frames(HEADING_SEC, fps);
    const lines: TimedLine[] = [];
    for (const [li, line] of scene.lines.entries()) {
      const sec = durations[line.id];
      if (sec === undefined) throw new Error(`セリフ ${line.id} の声の長さがありません（make-voices.ts を実行してください）`);
      const t: TimedLine = { ...line, from: cursor, durationInFrames: frames(sec, fps) };
      let end = t.from + t.durationInFrames;
      if (line.tsukkomi) {
        t.tsukkomiFrom = end + frames(TSUKKOMI_DELAY_SEC, fps);
        t.tsukkomiDurationInFrames = frames(TSUKKOMI_SEC, fps);
        end = t.tsukkomiFrom + t.tsukkomiDurationInFrames;
      }
      lines.push(t);
      const isLastLine = li === scene.lines.length - 1;
      cursor = isLastLine ? end : end + frames(GAP_SEC, fps);
    }
    cursor += frames(si === scenes.length - 1 ? TAIL_SEC : GAP_SEC, fps);
    timed.push({ scene, from, durationInFrames: cursor - from, headingFrom, lines });
  }
  const tsukkomiFroms = timed.flatMap((s) => s.lines.map((l) => l.tsukkomiFrom ?? -1));
  const lastTsukkomiFrom = Math.max(...tsukkomiFroms);
  return { scenes: timed, totalFrames: cursor, bgmEndFrame: lastTsukkomiFrom >= 0 ? lastTsukkomiFrom : cursor };
}
