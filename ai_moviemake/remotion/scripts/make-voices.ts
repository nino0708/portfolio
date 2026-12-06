// 台本の全セリフをずんだもんの声で wav にして、長さを public/chipi/timings.json に書く
// 使い方（VOICEVOX エンジンを起動してから）: node scripts/make-voices.ts
// 確認用に、全セリフをつないだ samples/ちぴ役_全セリフ.wav も作る
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { CHIPI_SPEAKER_ID, SCENES, SPEED_SCALE, voiceText } from "../src/chipi/script.ts";
import type { Timings } from "../src/chipi/timeline.ts";
import { synthesize } from "./voicevox.ts";

const VOICE_DIR = join(import.meta.dirname, "../public/chipi/voice");
const TIMINGS = join(import.meta.dirname, "../public/chipi/timings.json");
const REVIEW = join(import.meta.dirname, "../../samples/ちぴ役_全セリフ.wav");

export { voiceText };

// 聞き比べやすいよう、セリフの間に0.4秒の無音を入れて1本につなぐ
export function joinForReview(files: string[], out: string): void {
  mkdirSync(dirname(out), { recursive: true });
  const pads = files.map((_, i) => `[${i}]apad=pad_dur=0.4[a${i}]`).join(";");
  const joins = files.map((_, i) => `[a${i}]`).join("");
  execFileSync("ffmpeg", [
    "-hide_banner", "-loglevel", "error", "-y",
    ...files.flatMap((f) => ["-i", f]),
    "-filter_complex", `${pads};${joins}concat=n=${files.length}:v=0:a=1`,
    out,
  ]);
}

// wav の中の「fmt 」と「data」の情報から長さ（秒）を出す
export function wavDurationSec(wav: Uint8Array): number {
  const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
  const tag = (at: number) => String.fromCharCode(...wav.slice(at, at + 4));
  let byteRate = 0;
  for (let at = 12; at + 8 <= wav.byteLength; ) {
    const size = view.getUint32(at + 4, true);
    if (tag(at) === "fmt ") byteRate = view.getUint32(at + 16, true);
    if (tag(at) === "data") return size / byteRate;
    at += 8 + size + (size % 2);
  }
  throw new Error("wav に data が見つかりません");
}

if (import.meta.main) {
  mkdirSync(VOICE_DIR, { recursive: true });
  const timings: Timings = {};
  const files: string[] = [];
  for (const line of SCENES.flatMap((s) => s.lines)) {
    const wav = await synthesize(voiceText(line), CHIPI_SPEAKER_ID, SPEED_SCALE);
    const file = join(VOICE_DIR, `${line.id}.wav`);
    writeFileSync(file, wav);
    files.push(file);
    timings[line.id] = { sec: wavDurationSec(wav), voice: voiceText(line) };
    console.log(`${line.id}\t${timings[line.id].sec.toFixed(2)}秒\t${voiceText(line)}`);
  }
  writeFileSync(TIMINGS, JSON.stringify(timings, null, 2) + "\n");
  joinForReview(files, REVIEW);
  console.log(`確認用: ${REVIEW}`);
}
