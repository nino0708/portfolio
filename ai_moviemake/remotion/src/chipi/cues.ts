// タイムラインから「いつ何の効果音を鳴らすか」「いつ口を動かすか」「テロップをいつまで出すか」を決める
// （Remotion を import しない純粋な計算。テストは cues.test.ts）
import type { Face } from "./script.ts";
import type { TimedLine, TimedScene } from "./timeline.ts";

export type Cue = { frame: number; sound: "heading" | "tsukkomi" | "odoroki" | "ochi" };

export function soundCues(scenes: TimedScene[]): Cue[] {
  const cues: Cue[] = [];
  for (const scene of scenes) {
    if (scene.headingFrom !== undefined) cues.push({ frame: scene.headingFrom, sound: "heading" });
    for (const line of scene.lines) {
      if (line.reveal) cues.push({ frame: line.from, sound: "odoroki" });
      if (line.tsukkomiFrom !== undefined) cues.push({ frame: line.tsukkomiFrom, sound: "tsukkomi" });
    }
  }
  cues.sort((a, b) => a.frame - b.frame);
  // 最後のツッコミはオチなので「ちゃんちゃん」に差し替える（tsconfig の lib に findLastIndex が無いので後ろから探す）
  for (let i = cues.length - 1; i >= 0; i--) {
    if (cues[i].sound !== "tsukkomi") continue;
    cues[i] = { ...cues[i], sound: "ochi" };
    break;
  }
  return cues;
}

export function isTalking(scenes: TimedScene[], frame: number): boolean {
  return scenes.some((s) => s.lines.some((l) => frame >= l.from && frame < l.from + l.durationInFrames));
}

// 場面の中の各セリフのテロップの出る範囲。次のセリフが始まるまで（最後は場面の終わりまで）出しっぱなし
export function telopSpans(scene: TimedScene): { line: TimedLine; from: number; durationInFrames: number }[] {
  const sceneEnd = scene.from + scene.durationInFrames;
  return scene.lines.map((line, i) => {
    const until = scene.lines[i + 1]?.from ?? sceneEnd;
    return { line, from: line.from, durationInFrames: until - line.from };
  });
}

// いまの表情と、その表情になったフレーム。セリフの頭で face に、reaction 付きのツッコミの頭で reaction に変わる
export function faceAt(scenes: TimedScene[], frame: number): { face: Face; since: number } {
  const lines = scenes.flatMap((s) => s.lines);
  let current = { face: lines[0]?.face ?? "love", since: 0 };
  for (const line of lines) {
    if (line.from <= frame) current = { face: line.face ?? current.face, since: line.from };
    if (line.reaction && line.tsukkomiFrom !== undefined && line.tsukkomiFrom <= frame) {
      current = { face: line.reaction, since: line.tsukkomiFrom };
    }
  }
  return current;
}
