import { test } from "node:test";
import assert from "node:assert/strict";
import { SCENES } from "./script.ts";

const lines = SCENES.flatMap((s) => s.lines);

test("セリフは1行18文字以内・2行まで", () => {
  for (const line of lines) {
    const rows = line.text.split("\n");
    assert.ok(rows.length <= 2, `${line.id} が3行以上`);
    for (const row of rows) assert.ok([...row].length <= 18, `${line.id} の「${row}」が18文字を超える`);
  }
});

test("ツッコミは14文字以内", () => {
  for (const line of lines) {
    if (line.tsukkomi) assert.ok([...line.tsukkomi].length <= 14, `${line.id} のツッコミが長い`);
  }
});

test("line id は重複しない", () => {
  assert.equal(new Set(lines.map((l) => l.id)).size, lines.length);
});

test("台本は5場面・14セリフ", () => {
  assert.equal(SCENES.length, 5);
  assert.equal(lines.length, 14);
});
