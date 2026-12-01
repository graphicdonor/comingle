// Generates the "Listen" audio for the Dhammapada verses with ElevenLabs,
// once, ahead of time: the Pali chanted (Taksh) and the Hindi and English
// translation read (Kanika), as for the prayers (LINE_VOICE in
// src/lib/practice/tts-config.ts). Clips are served by the site
// (public/audio/verses/{n}/) and cached by the Android app when played.
// Re-running only makes clips that are missing or whose text, voice or
// settings changed; old clips are removed only after all new ones are made.
//
//   npx tsx scripts/generate-verse-audio.ts             # all 423 verses
//   npx tsx scripts/generate-verse-audio.ts 1-26        # a range
//
// Reads ELEVENLABS_API_KEY from .env.local. Clips are re-encoded to 40 kbps
// mono AAC (.m4a) with macOS's afconvert. Stops cleanly when the ElevenLabs
// quota runs out; run it again later to continue.

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { VERSES } from "../src/lib/learn/dhammapada";
import { verseTexts } from "../src/lib/learn/dhammapada-audio";
import { clipHash, ELEVEN_MODEL, speakLine, type ClipLang } from "../src/lib/practice/tts-config";

const ROOT = join(__dirname, "..");
const OUT_DIR = join(ROOT, "public/audio/verses");

function env(name: string): string | undefined {
  if (process.env[name]) return process.env[name];
  const file = join(ROOT, ".env.local");
  if (!existsSync(file)) return undefined;
  const line = readFileSync(file, "utf8").split("\n").find((l) => l.startsWith(`${name}=`));
  return line?.slice(name.length + 1).trim().replace(/^["']|["']$/g, "") || undefined;
}

async function main() {
  const key = env("ELEVENLABS_API_KEY");
  if (!key) {
    console.error("ELEVENLABS_API_KEY is empty. Add it to .env.local (that file is not committed).");
    process.exit(1);
  }
  const range = process.argv[2]?.match(/^(\d+)(?:-(\d+))?$/);
  const from = range ? Number(range[1]) : 1;
  const to = range ? Number(range[2] ?? range[1]) : VERSES.length;

  const jobs: { label: string; text: string; lang: ClipLang; path: string }[] = [];
  const stale: string[] = [];
  let kept = 0;
  let chars = 0;
  for (const v of VERSES) {
    if (v.n < from || v.n > to) continue;
    const dir = join(OUT_DIR, String(v.n));
    mkdirSync(dir, { recursive: true });
    const used = new Set<string>();
    for (const [lang, text] of verseTexts(v)) {
      const file = `${lang}-${clipHash(text, lang)}.m4a`;
      used.add(file);
      if (existsSync(join(dir, file))) kept++;
      else {
        jobs.push({ label: `verse ${v.n} ${lang}`, text, lang, path: join(dir, file) });
        chars += text.length;
      }
    }
    for (const f of readdirSync(dir)) if (!used.has(f)) stale.push(join(dir, f));
  }
  console.log(`${jobs.length} clips to make (${chars} characters), ${kept} already made.`);

  let made = 0;
  let next = 0;
  let stopped: string | null = null;
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      while (next < jobs.length && !stopped) {
        const job = jobs[next++];
        const mp3 = job.path.replace(/\.m4a$/, ".mp3");
        try {
          writeFileSync(mp3, await speakLine(job.text, job.lang, key));
        } catch (e) {
          stopped = e instanceof Error ? e.message : String(e);
          break;
        }
        execFileSync("afconvert", ["-f", "m4af", "-d", "aac", "-b", "40000", mp3, job.path]);
        rmSync(mp3);
        console.log(`${++made}/${jobs.length}  ${job.label}`);
      }
    }),
  );
  if (stopped) {
    console.error(`\nStopped after ${made} clips: ${stopped}\nRun again to continue; finished clips are kept.`);
  } else {
    for (const f of stale) rmSync(f);
  }
  execFileSync("npx", ["tsx", join(ROOT, "scripts/fetch-cms-content.ts")], { stdio: "inherit" });
  console.log(`\n${made} generated, ${kept} unchanged. ElevenLabs ${ELEVEN_MODEL}.`);
  if (stopped) process.exit(1);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
