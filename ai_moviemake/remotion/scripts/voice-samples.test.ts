import { test } from "node:test";
import assert from "node:assert/strict";
import { sampleFileName } from "./voice-samples.ts";

test("サンプルのファイル名は番号つきのキャラ名", () => {
  assert.equal(sampleFileName(0, "四国めたん"), "01_四国めたん.wav");
});

test("キャラ名に「/」があってもファイル名が作れる", () => {
  assert.equal(sampleFileName(17, "小夜/SAYO"), "18_小夜_SAYO.wav");
});
