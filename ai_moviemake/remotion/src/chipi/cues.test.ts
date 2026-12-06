import { test } from "node:test";
import assert from "node:assert/strict";
import type { Scene } from "./script.ts";
import { buildTimeline } from "./timeline.ts";
import { faceAt, isTalking, soundCues, telopSpans } from "./cues.ts";

const FPS = 30;
const scenes: Scene[] = [
  { id: "a", visual: "title", lines: [{ id: "a1", text: "あ", tsukkomi: "つ1" }] },
  {
    id: "b",
    heading: "見出し",
    visual: "giraffe",
    lines: [
      { id: "b1", text: "い" },
      { id: "b2", text: "う", reveal: true },
      { id: "b3", text: "え", tsukkomi: "つ2" },
    ],
  },
  { id: "c", visual: "ending", lines: [{ id: "c1", text: "お", tsukkomi: "つ3" }] },
];
const durations = { a1: 1, b1: 1, b2: 1, b3: 1, c1: 1 };
const tl = buildTimeline(scenes, durations, FPS);
const line = (id: string) => tl.scenes.flatMap((s) => s.lines).find((l) => l.id === id)!;
const cues = soundCues(tl.scenes);

test("見出しが出るときに heading が鳴る", () => {
  assert.deepEqual(
    cues.filter((c) => c.sound === "heading"),
    [{ frame: tl.scenes[1].headingFrom, sound: "heading" }],
  );
});

test("ツッコミが出るときに tsukkomi が鳴り、最後のツッコミだけは ochi になる", () => {
  assert.deepEqual(
    cues.filter((c) => c.sound === "tsukkomi" || c.sound === "ochi"),
    [
      { frame: line("a1").tsukkomiFrom, sound: "tsukkomi" },
      { frame: line("b3").tsukkomiFrom, sound: "tsukkomi" },
      { frame: line("c1").tsukkomiFrom, sound: "ochi" },
    ],
  );
});

test("答えを出すセリフの頭で odoroki が鳴る", () => {
  assert.deepEqual(
    cues.filter((c) => c.sound === "odoroki"),
    [{ frame: line("b2").from, sound: "odoroki" }],
  );
});

test("効果音は時間順に並ぶ", () => {
  const frames = cues.map((c) => c.frame);
  assert.deepEqual(frames, [...frames].sort((x, y) => x - y));
});

test("声が出ている間だけ口が動く", () => {
  const b1 = line("b1");
  assert.equal(isTalking(tl.scenes, b1.from), true);
  assert.equal(isTalking(tl.scenes, b1.from + b1.durationInFrames - 1), true);
  assert.equal(isTalking(tl.scenes, b1.from + b1.durationInFrames), false);
  assert.equal(isTalking(tl.scenes, tl.scenes[1].headingFrom!), false);
  assert.equal(isTalking(tl.scenes, line("a1").tsukkomiFrom!), false);
});

test("セリフのテロップは次のセリフまで出しっぱなし（すき間でちらつかない）", () => {
  const spans = telopSpans(tl.scenes[1]);
  assert.deepEqual(
    spans.map((s) => s.line.id),
    ["b1", "b2", "b3"],
  );
  for (const [i, span] of spans.entries()) {
    assert.equal(span.from, span.line.from);
    const next = spans[i + 1];
    if (next) assert.equal(span.from + span.durationInFrames, next.from);
  }
});

test("場面の最後のセリフのテロップは、ツッコミが終わって場面が終わるまで出る", () => {
  const scene = tl.scenes[1];
  const last = telopSpans(scene).at(-1)!;
  assert.equal(last.from + last.durationInFrames, scene.from + scene.durationInFrames);
});

const faceScenes: Scene[] = [
  {
    id: "f",
    visual: "title",
    lines: [
      { id: "f1", text: "あ", face: "wave", tsukkomi: "つ", reaction: "cry" },
      { id: "f2", text: "い", face: "think", tsukkomi: "つ" },
    ],
  },
  { id: "g", heading: "見出し", visual: "giraffe", lines: [{ id: "g1", text: "う", face: "surprise" }] },
];
const ftl = buildTimeline(faceScenes, { f1: 1, f2: 1, g1: 1 }, FPS);
const fl = (id: string) => ftl.scenes.flatMap((s) => s.lines).find((l) => l.id === id)!;

test("セリフが始まるとそのセリフの表情になる", () => {
  assert.deepEqual(faceAt(ftl.scenes, 0), { face: "wave", since: 0 });
  assert.deepEqual(faceAt(ftl.scenes, fl("f2").from + 3), { face: "think", since: fl("f2").from });
});

test("ツッコミが入ると reaction の表情になり、次のセリフまでそのまま", () => {
  const t = fl("f1").tsukkomiFrom!;
  assert.deepEqual(faceAt(ftl.scenes, t), { face: "cry", since: t });
  assert.deepEqual(faceAt(ftl.scenes, fl("f2").from - 1), { face: "cry", since: t });
});

test("reaction の無いツッコミでは表情は変わらない", () => {
  assert.deepEqual(faceAt(ftl.scenes, fl("f2").tsukkomiFrom! + 2), { face: "think", since: fl("f2").from });
});

test("見出しの間は前の表情のまま", () => {
  assert.deepEqual(faceAt(ftl.scenes, ftl.scenes[1].headingFrom!), { face: "think", since: fl("f2").from });
  assert.deepEqual(faceAt(ftl.scenes, fl("g1").from), { face: "surprise", since: fl("g1").from });
});
