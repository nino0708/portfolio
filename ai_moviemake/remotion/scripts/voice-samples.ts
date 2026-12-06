// 全キャラクターに同じセリフを読ませて、聞き比べ用の wav を samples/voices/ に作る
// 使い方（VOICEVOX エンジンを起動してから）: node scripts/voice-samples.ts
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { listSpeakers, pickNormalStyle, synthesize } from "./voicevox.ts";

const LINE = "どうも、ちぴです！今日は、明日だれかに話したくなる雑学を、3つ紹介します！";
const OUT_DIR = join(import.meta.dirname, "../../samples/voices");

// キャラ名に「/」が入ることがある（例: 小夜/SAYO）ので、ファイル名に使えない文字は _ にする
export function sampleFileName(index: number, name: string): string {
  return `${String(index + 1).padStart(2, "0")}_${name.replace(/[/\\:]/g, "_")}.wav`;
}

if (import.meta.main) {
  mkdirSync(OUT_DIR, { recursive: true });
  const speakers = await listSpeakers();
  for (const [i, speaker] of speakers.entries()) {
    const style = pickNormalStyle(speaker);
    const file = sampleFileName(i, speaker.name);
    writeFileSync(join(OUT_DIR, file), await synthesize(LINE, style.id, 1.15));
    console.log(`${file}\tスタイル: ${style.name}\tstyle id: ${style.id}`);
  }
}
