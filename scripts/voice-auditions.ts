// Voice auditions for the narration: several ElevenLabs voices read the same
// short passages (a Jātaka paragraph in Hindi and English, Buddha Vandanā
// chanted in Pali, Dhammapada verse 5), and a page lets you compare them.
//
//   npx tsx scripts/voice-auditions.ts --search            # list candidate voices from the Voice Library
//   npx tsx scripts/voice-auditions.ts <voiceId> [...]      # audition these voices
//
// Output: ~/wepray-release/voice-auditions/index.html (open it in a browser).
// Reads ELEVENLABS_API_KEY from .env.local. Costs about 900 characters per voice.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { getStory } from "../src/lib/learn/jataka";
import { getVerse } from "../src/lib/learn/dhammapada";
import { paliToDevanagari } from "../src/lib/practice/pali-devanagari";
import { ELEVEN_MODEL, elevenSpeak, VOICE_SETTINGS, type VoiceUse } from "../src/lib/practice/tts-config";

const ROOT = join(__dirname, "..");
const OUT = join(homedir(), "wepray-release/voice-auditions");

function env(name: string): string | undefined {
  if (process.env[name]) return process.env[name];
  const file = join(ROOT, ".env.local");
  if (!existsSync(file)) return undefined;
  const line = readFileSync(file, "utf8").split("\n").find((l) => l.startsWith(`${name}=`));
  return line?.slice(name.length + 1).trim().replace(/^["']|["']$/g, "") || undefined;
}

const KEY = env("ELEVENLABS_API_KEY");
if (!KEY) {
  console.error("ELEVENLABS_API_KEY is missing from .env.local.");
  process.exit(1);
}

async function search() {
  const seen = new Map<string, string>();
  for (const q of ["language=hi&use_cases=narrative_story", "language=hi&use_cases=informative_educational", "language=hi&use_cases=conversational", "accent=indian&language=en&use_cases=narrative_story"]) {
    const res = await fetch(`https://api.elevenlabs.io/v1/shared-voices?page_size=30&sort=usage_character_count_1y&${q}`, { headers: { "xi-api-key": KEY! } });
    const d = await res.json();
    if (!res.ok) throw new Error(JSON.stringify(d));
    for (const v of d.voices) {
      if (seen.has(v.voice_id)) continue;
      seen.set(v.voice_id, `${v.voice_id}  ${v.public_owner_id}  ${v.name} | ${v.gender} ${v.age} ${v.accent} | ${v.use_case} ${v.descriptive ?? ""} | ${(v.description ?? "").slice(0, 90).replace(/\s+/g, " ")}`);
    }
  }
  console.log([...seen.values()].join("\n"));
}

/** The passages each voice reads, and which use (settings) they audition. */
function passages(): { id: string; label: string; use: VoiceUse; text: string }[] {
  const hare = getStory("sasa-jataka")!;
  const v5 = getVerse(5)!;
  return [
    { id: "story-hi", label: "Story, Hindi: the Hare in the Moon", use: "story", text: hare.paragraphs[0].hi },
    { id: "story-en", label: "Story, English: the Hare in the Moon", use: "story", text: hare.paragraphs[0].en },
    { id: "chant-pi", label: "Pali chant: Buddha Vandanā", use: "chant", text: paliToDevanagari("Namo tassa bhagavato arahato sammāsambuddhassa.") },
    { id: "verse-pi", label: "Dhammapada 5, Pali", use: "chant", text: paliToDevanagari(v5.pi.join(" ")) },
    { id: "verse-hi", label: "Dhammapada 5, Hindi", use: "verse", text: v5.hi ?? "" },
  ];
}

async function audition(voices: string[]) {
  mkdirSync(OUT, { recursive: true });
  const list = passages();
  let chars = 0;
  for (const voice of voices) {
    for (const p of list) {
      const file = join(OUT, `${voice}-${p.id}.mp3`);
      if (existsSync(file)) continue;
      process.stdout.write(`${voice} ${p.id}… `);
      writeFileSync(file, await elevenSpeak(p.text, voice, p.use, KEY!, "mp3_44100_128"));
      chars += p.text.length;
      console.log("ok");
    }
  }
  const names = Object.fromEntries(voices.map((v) => [v, process.env[`NAME_${v}`] ?? v]));
  const html = `<!doctype html><meta charset="utf-8"><title>WePray voice auditions</title>
<style>body{font:16px system-ui;margin:32px;background:#F7F2E8;color:#2A1A1C}h2{margin-top:32px}table{border-collapse:collapse}td{padding:8px 14px;border-bottom:1px solid #E7DCC8}p{color:#6E6560;max-width:720px}</style>
<h1>WePray voice auditions</h1><p>Model ${ELEVEN_MODEL}. Story settings ${JSON.stringify(VOICE_SETTINGS.story)}; chant settings ${JSON.stringify(VOICE_SETTINGS.chant)}.</p>
${list
  .map(
    (p) => `<h2>${p.label}</h2><p>${p.text}</p><table>${voices
      .map((v, i) => `<tr><td><b>Voice ${i + 1}</b><br><small>${names[v]}</small></td><td><audio controls preload="none" src="${v}-${p.id}.mp3"></audio></td></tr>`)
      .join("")}</table>`,
  )
  .join("")}`;
  writeFileSync(join(OUT, "index.html"), html);
  console.log(`\n${chars} characters used. Open ${join(OUT, "index.html")}`);
}

const args = process.argv.slice(2);
(args[0] === "--search" ? search() : args.length ? audition(args) : Promise.resolve(console.log("Give voice IDs, or --search."))).catch((e) => {
  console.error(e);
  process.exit(1);
});
