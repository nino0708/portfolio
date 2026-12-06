// このMacで動かしている VOICEVOX エンジン（http://127.0.0.1:50021）を呼び出す
export const ENGINE_URL = "http://127.0.0.1:50021";

export type Speaker = {
  name: string;
  speaker_uuid: string;
  styles: { id: number; name: string }[];
};

async function call(baseUrl: string, path: string, init?: RequestInit): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(baseUrl + path, init);
  } catch {
    throw new Error(`VOICEVOX エンジンが起動していません（${baseUrl}）`);
  }
  if (!res.ok) {
    throw new Error(`VOICEVOX エンジンがエラーを返しました: ${res.status} ${path} ${await res.text()}`);
  }
  return res;
}

export function pickNormalStyle(speaker: Speaker): Speaker["styles"][number] {
  return speaker.styles.find((s) => s.name === "ノーマル") ?? speaker.styles[0];
}

export async function listSpeakers(baseUrl = ENGINE_URL): Promise<Speaker[]> {
  return (await call(baseUrl, "/speakers")).json();
}

export async function speakerPolicy(uuid: string, baseUrl = ENGINE_URL): Promise<string> {
  const info = await (await call(baseUrl, `/speaker_info?speaker_uuid=${encodeURIComponent(uuid)}`)).json();
  return info.policy;
}

export async function synthesize(
  text: string,
  speaker: number,
  speedScale: number,
  baseUrl = ENGINE_URL,
): Promise<Uint8Array> {
  const q = new URLSearchParams({ text, speaker: String(speaker) });
  const query = await (await call(baseUrl, `/audio_query?${q}`, { method: "POST" })).json();
  query.speedScale = speedScale;
  const res = await call(baseUrl, `/synthesis?speaker=${speaker}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(query),
  });
  return new Uint8Array(await res.arrayBuffer());
}
