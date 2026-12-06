import { test } from "node:test";
import assert from "node:assert/strict";
import { listSpeakers, pickNormalStyle, synthesize } from "./voicevox.ts";

// 何も動いていないポートを指定して、エンジンが無いときの挙動を確かめる
const CLOSED = "http://127.0.0.1:1";

test("エンジンに繋がらないとき、音声作成は分かりやすいエラーになる", async () => {
  await assert.rejects(synthesize("テスト", 1, 1.0, CLOSED), /VOICEVOX エンジンが起動していません/);
});

test("エンジンに繋がらないとき、キャラ一覧も分かりやすいエラーになる", async () => {
  await assert.rejects(listSpeakers(CLOSED), /VOICEVOX エンジンが起動していません/);
});

const speaker = (styles: { id: number; name: string }[]) => ({ name: "テスト", speaker_uuid: "x", styles });

test("キャラの声は「ノーマル」を優先して選ぶ", () => {
  assert.equal(pickNormalStyle(speaker([{ id: 3, name: "あまあま" }, { id: 1, name: "ノーマル" }])).id, 1);
});

test("「ノーマル」が無いキャラは最初の声を選ぶ", () => {
  assert.equal(pickNormalStyle(speaker([{ id: 7, name: "ささやき" }, { id: 8, name: "ひそひそ" }])).id, 7);
});
