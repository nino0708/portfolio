import { test } from "node:test";
import assert from "node:assert/strict";
import { SCENES, voiceText } from "./script.ts";
import { buildTimeline, checkedDurations, type Durations, type Timings } from "./timeline.ts";

const FPS = 30;
const allLines = SCENES.flatMap((s) => s.lines);
const twoSec: Durations = Object.fromEntries(allLines.map((l) => [l.id, 2.0]));
const tl = buildTimeline(SCENES, twoSec, FPS);
const timedLines = tl.scenes.flatMap((s) => s.lines);

test("最初のセリフは0フレームから始まる", () => {
  assert.equal(tl.scenes[0].lines[0].from, 0);
});

test("セリフの長さは音声の長さと同じ", () => {
  for (const line of timedLines) assert.equal(line.durationInFrames, 60);
});

test("ツッコミはセリフ終了の0.2秒後", () => {
  for (const line of timedLines) {
    if (line.tsukkomi) assert.equal(line.tsukkomiFrom, line.from + line.durationInFrames + 6);
  }
});

test("ツッコミは場面の中に収まる", () => {
  for (const scene of tl.scenes) {
    for (const line of scene.lines) {
      if (line.tsukkomiFrom === undefined) continue;
      assert.ok(line.tsukkomiFrom + line.tsukkomiDurationInFrames! <= scene.from + scene.durationInFrames, line.id);
    }
  }
});

test("ツッコミ中は次のセリフが始まらない", () => {
  for (const [i, line] of timedLines.entries()) {
    const next = timedLines[i + 1];
    if (line.tsukkomiFrom === undefined || !next) continue;
    assert.ok(next.from >= line.tsukkomiFrom + line.tsukkomiDurationInFrames!, `${line.id} → ${next.id}`);
  }
});

test("見出しのある場面はセリフの前に1.5秒", () => {
  for (const scene of tl.scenes) {
    if (!scene.scene.heading) continue;
    assert.equal(scene.lines[0].from - scene.headingFrom!, 45);
  }
});

test("最後のツッコミでBGMが止まる", () => {
  const ed2 = timedLines.find((l) => l.id === "ed2")!;
  assert.equal(tl.bgmEndFrame, ed2.tsukkomiFrom);
});

test("動画の長さは最後の場面の終わり", () => {
  const last = tl.scenes[tl.scenes.length - 1];
  assert.equal(tl.totalFrames, last.from + last.durationInFrames);
});

test("長さが無いセリフはエラー", () => {
  const { qr2: _drop, ...missing } = twoSec;
  assert.throws(() => buildTimeline(SCENES, missing, FPS), /qr2/);
});

const voiced: Timings = Object.fromEntries(allLines.map((l) => [l.id, { sec: 2.0, voice: voiceText(l) }]));

test("声の記録が台本と合っていれば、その長さを使う", () => {
  assert.deepEqual(checkedDurations(SCENES, voiced), twoSec);
});

test("台本のセリフを直したのに声を作り直していないと、止まって知らせる", () => {
  const edited = SCENES.map((s) => ({ ...s, lines: s.lines.map((l) => (l.id === "qr1" ? { ...l, text: "QRコードは、\n日本で生まれました" } : l)) }));
  assert.throws(() => checkedDurations(edited, voiced), /qr1.*make-voices\.ts/);
});

test("声の記録が無いセリフがあると、止まって知らせる", () => {
  const { op1: _, ...missing } = voiced;
  assert.throws(() => checkedDurations(SCENES, missing), /op1.*make-voices\.ts/);
});
