// Generates the narrated "Listen" audio for the Jātaka tales and the
// Dhammapada commentary stories with ElevenLabs, once, ahead of time: the
// title, each paragraph and the lesson, in Hindi and English (see storyParts
// in src/lib/learn/jataka.ts). Each story has its own narrator (storyVoice in
// src/lib/practice/tts-config.ts). The clips are served by the site and
// cached by the Android app (public/audio/stories), so no key reaches a
// reader. Re-running only makes clips for text, voice or settings that are
// new or changed; old clips are removed only after all new ones are made.
//
//   npx tsx scripts/generate-story-audio.ts                # every story
//   npx tsx scripts/generate-story-audio.ts sasa-jataka    # one story
//
// Reads ELEVENLABS_API_KEY from .env.local. Clips are re-encoded to 40 kbps
// mono AAC (.m4a) with macOS's afconvert.

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { STORIES, storyParts } from "../src/lib/learn/jataka";
import { COMMENTARY_STORIES } from "../src/lib/learn/dhammapada-stories";
import { ELEVEN_MODEL, speakStory, storyClipHash, storyVoice } from "../src/lib/practice/tts-config";

const ROOT = join(__dirname, "..");
const OUT_DIR = join(ROOT, "public/audio/stories");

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
  const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const jobs: { label: string; text: string; slug: string; path: string }[] = [];
  const stale: string[] = [];
  let kept = 0;

  // Jātaka tales and the Dhammapada commentary stories.
  for (const story of [...STORIES, ...COMMENTARY_STORIES]) {
    if (only.length && !only.includes(story.slug)) continue;
    const dir = join(OUT_DIR, story.slug);
    mkdirSync(dir, { recursive: true });
    const used = new Set<string>();
    for (const lang of ["hi", "en"] as const) {
      for (const part of storyParts(story, lang)) {
        const file = `${lang}-${storyClipHash(part.text, lang, story.slug)}.m4a`;
        used.add(file);
        if (existsSync(join(dir, file))) kept++;
        else jobs.push({ label: `${story.slug} ${part.key} ${lang} (${storyVoice(story.slug)})`, text: part.text, slug: story.slug, path: join(dir, file) });
      }
    }
    // Drop clips for text that has since changed.
    for (const f of readdirSync(dir)) if (!used.has(f)) stale.push(join(dir, f));
  }

  let made = 0;
  let next = 0;
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      while (next < jobs.length) {
        const job = jobs[next++];
        const mp3 = job.path.replace(/\.m4a$/, ".mp3");
        writeFileSync(mp3, await speakStory(job.text, job.slug, key));
        execFileSync("afconvert", ["-f", "m4af", "-d", "aac", "-b", "40000", mp3, job.path]);
        rmSync(mp3);
        console.log(`${++made}/${jobs.length}  ${job.label}`);
      }
    }),
  );

  // Only now, with every new clip made, remove the ones no longer used.
  for (const f of stale) rmSync(f);
  // The build maps story parts to these files (scripts/fetch-cms-content.ts).
  execFileSync("npx", ["tsx", join(ROOT, "scripts/fetch-cms-content.ts")], { stdio: "inherit" });
  console.log(`\n${made} generated, ${kept} unchanged, ${stale.length} old removed. ElevenLabs ${ELEVEN_MODEL}.`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
