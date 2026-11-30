import {mkdir, readFile, writeFile} from "node:fs/promises";

const root = new URL("../", import.meta.url);
const {SARVAM_API_KEY: key, SARVAM_VOICE_ID: voiceId} = process.env;
if (!key?.trim() || !voiceId?.trim()) {
  console.error("Set SARVAM_API_KEY and SARVAM_VOICE_ID in the local .env file.");
  process.exit(1);
}
if (!/^svc-[\w-]+$/.test(voiceId)) {
  console.error("SARVAM_VOICE_ID must be a saved Sarvam cloned voice ID (svc-…).");
  process.exit(1);
}

const page = await readFile(new URL("index.html", root), "utf8");
const transcript = page.match(/<p id="avatar-transcript" hidden>([^<]+)<\/p>/)?.[1].trim();
if (!transcript || [...transcript].length > 1000) {
  console.error("The avatar transcript must contain 1–1000 plain-text characters.");
  process.exit(1);
}
const form = new FormData();
form.set("text", transcript);
form.set("voice_id", voiceId);
form.set("language_code", "en-IN");
form.set("output_audio_codec", "mp3");

try {
  const response = await fetch("https://api.sarvam.ai/voices/clone", {
    method: "POST",
    headers: {"api-subscription-key": key},
    body: form,
    redirect: "error",
    signal: AbortSignal.timeout(60_000)
  });
  if (!response.ok) throw new Error(`Sarvam returned HTTP ${response.status}.`);
  const {audio_b64: base64} = await response.json();
  if (typeof base64 !== "string" || !base64.length) throw new Error("Sarvam returned no audio.");
  const mp3 = Buffer.from(base64, "base64");
  if (mp3.length < 4 || (mp3.toString("ascii", 0, 3) !== "ID3" &&
    !(mp3[0] === 0xff && (mp3[1] & 0xe0) === 0xe0))) throw new Error("Sarvam returned invalid MP3 data.");

  const manifestPath = new URL("assets/media.json", root);
  const media = JSON.parse(await readFile(manifestPath, "utf8"));
  await mkdir(new URL("assets/audio/", root), {recursive: true});
  await writeFile(new URL("assets/audio/avatar.mp3", root), mp3);
  await writeFile(manifestPath, JSON.stringify({...media, avatarAudio: true}, null, 2) + "\n");
  console.log("Generated assets/audio/avatar.mp3 and enabled it in assets/media.json.");
} catch (error) {
  console.error("Could not generate the avatar audio.", error instanceof Error ? error.message : "");
  process.exitCode = 1;
}
