import {access, mkdir, readFile, writeFile} from "node:fs/promises";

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

const sections = JSON.parse(await readFile(new URL("assets/narration.json", root), "utf8"));
const args = process.argv.slice(2);
const selected = args.length ? sections.filter(section => args.includes(section.id)) : sections;
if (!selected.length || args.some(id => !sections.some(section => section.id === id))) {
  console.error("Pass valid section IDs, or omit them to generate all missing clips.");
  process.exit(1);
}
await mkdir(new URL("assets/audio/", root), {recursive: true});
for (const section of selected) {
  const output = new URL(section.audio, root);
  if (!args.length && await access(output).then(() => true, () => false)) continue;
  try {
    await generate(section.text, output);
    console.log(`Generated ${section.audio}`);
  } catch (error) {
    console.error(`Could not generate ${section.id}.`, error instanceof Error ? error.message : "");
    process.exitCode = 1;
    // Stop on provider errors to avoid repeating a failing paid request.
    break;
  }
}

async function generate(transcript, output) {
  if (!transcript || [...transcript].length > 1000) throw new Error("Narration must contain 1–1000 characters.");
  const form = new FormData();
  form.set("text", transcript);
  form.set("voice_id", voiceId);
  form.set("language_code", "en-IN");
  form.set("output_audio_codec", "mp3");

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

  await writeFile(output, mp3);
}
