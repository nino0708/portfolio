// VOICEVOX エンジンを起動した状態で実行する: node --test scripts/voicevox.integration.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { listSpeakers, speakerPolicy, synthesize } from "./voicevox.ts";

test("キャラ一覧に、番号つきの声のスタイルが入っている", async () => {
  const speakers = await listSpeakers();
  assert.ok(speakers.length > 0);
  assert.equal(typeof speakers[0].styles[0].id, "number");
});

test("キャラの規約の文章を取れる", async () => {
  const [first] = await listSpeakers();
  const policy = await speakerPolicy(first.speaker_uuid);
  assert.ok(policy.length > 20);
});

test("文章から wav の音声ができる", async () => {
  const [first] = await listSpeakers();
  const wav = await synthesize("こんにちは", first.styles[0].id, 1.15);
  const head = new TextDecoder().decode(wav.slice(0, 12));
  assert.equal(head.slice(0, 4), "RIFF");
  assert.equal(head.slice(8, 12), "WAVE");
});
