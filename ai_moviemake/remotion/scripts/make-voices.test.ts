import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { joinForReview, voiceText, wavDurationSec } from "./make-voices.ts";

// 24000Hz・16bit・モノラルで dataBytes バイトの音声データを持つ wav を作る
function wav(dataBytes: number): Uint8Array {
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // モノラル
  buf.writeUInt32LE(24000, 24); // サンプリング周波数
  buf.writeUInt32LE(48000, 28); // 1秒あたりのバイト数
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(dataBytes, 40);
  return new Uint8Array(buf);
}

test("wav の長さを秒で読める", () => {
  assert.equal(wavDurationSec(wav(48000)), 1.0);
  assert.equal(wavDurationSec(wav(72000)), 1.5);
});

test("声には読み（yomi）があればそれを使う", () => {
  assert.equal(voiceText({ id: "x", text: "QRコード", yomi: "キューアールコード" }), "キューアールコード");
});

test("読みが無ければテロップの文から改行を除いて読む", () => {
  assert.equal(voiceText({ id: "x", text: "キリンの首の骨って、\n何個あると思いますか？" }), "キリンの首の骨って、何個あると思いますか？");
});

test("確認用のつなぎ wav は、出力先のフォルダが無くても作れる（git に入らない samples/ が無い Mac）", () => {
  const tmp = mkdtempSync(join(tmpdir(), "chipi-"));
  const files = [join(tmp, "a.wav"), join(tmp, "b.wav")];
  for (const f of files) writeFileSync(f, wav(4800));
  const out = join(tmp, "まだ無い", "全セリフ.wav");
  joinForReview(files, out);
  assert.ok(existsSync(out));
});
