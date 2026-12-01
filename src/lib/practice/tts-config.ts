// Settings for the narration clips, shared by everything that makes or finds
// them: the generator scripts (scripts/generate-*-audio.ts), the CMS's audio
// tool and the build step that maps text to clips (scripts/fetch-cms-content.ts).
// A clip's file name carries a hash of its voice, settings and text, so it is
// kept while all three are unchanged and remade when any of them changes.
//
// Voices are ElevenLabs Voice Library voices (Indian narrators who speak
// both Hindi and English), chosen by audition (scripts/voice-auditions.ts):
// - Pali is chanted by Taksh, slowly and evenly.
// - Hindi and English meanings of prayers and verses are read by Kanika.
// - Each story has its own narrator, the four taking turns, with the same
//   voice for its Hindi and English.

import { createHash } from "node:crypto";

export type ClipLang = "pi" | "hi" | "en";
export type StoryLang = "hi" | "en";

export const ELEVEN_MODEL = process.env.ELEVEN_MODEL ?? "eleven_multilingual_v2";

export const VOICES = {
  zara: "ADd2WEtjmwokqUr0Y5Ad", // Zara: soft and serene (female)
  monika: "1qEiC6qsybMkmnNdVMbK", // Monika Sogam: calm and natural (female)
  kanika: "H6QPv2pQZDcGqLwDTIJQ", // Kanika: soft and smooth (female)
  taksh: "qDuRKMlYmrm8trt5QyBn", // Taksh: calm and smooth (male)
} as const;
type VoiceName = keyof typeof VOICES;

export type VoiceUse = "story" | "chant" | "verse";

export const VOICE_SETTINGS: Record<VoiceUse, { stability: number; similarity_boost: number; style: number; use_speaker_boost: boolean; speed: number }> = {
  story: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true, speed: 0.95 },
  chant: { stability: 0.7, similarity_boost: 0.8, style: 0.1, use_speaker_boost: true, speed: 0.8 },
  verse: { stability: 0.55, similarity_boost: 0.8, style: 0.15, use_speaker_boost: true, speed: 0.9 },
};

/** Prayer lines and Dhammapada verses: who reads each language, and how. */
export const LINE_VOICE: Record<ClipLang, { voice: VoiceName; use: VoiceUse }> = {
  pi: { voice: "taksh", use: "chant" },
  hi: { voice: "kanika", use: "verse" },
  en: { voice: "kanika", use: "verse" },
};

const NARRATORS: VoiceName[] = ["zara", "monika", "kanika", "taksh"];

/** Each story's narrator, taking turns in the order the stories were added. */
const STORY_ORDER = [
  "sasa-jataka", "nigrodhamiga-jataka", "mahakapi-jataka", "sumsumara-jataka", "kacchapa-jataka",
  "tittira-jataka", "sammodamana-jataka", "baka-jataka", "mahasuka-jataka", "ruru-jataka",
  "apannaka-jataka", "seriva-jataka", "cullakasetthi-jataka", "mahilamukha-jataka", "nandivisala-jataka",
  "nacca-jataka", "vattaka-jataka", "sihacamma-jataka", "kurungamiga-jataka", "mahisa-jataka",
  "cakkhupala", "matthakundali", "kala-yakkhini", "kosambi-monks", "culapanthaka",
  "putigatta-tissa", "patacara", "kisa-gotami", "angulimala", "uttara",
];

/** The narrator of a story. Stories added later get one from their slug, so nothing reshuffles. */
export function storyVoice(slug: string): VoiceName {
  const i = STORY_ORDER.indexOf(slug);
  if (i >= 0) return NARRATORS[i % NARRATORS.length];
  const h = createHash("sha256").update(slug).digest()[0];
  return NARRATORS[h % NARRATORS.length];
}

const digest = (parts: string[]) => createHash("sha256").update(parts.join("\u0000")).digest("hex").slice(0, 10);

/** Content hash in a prayer or verse clip's file name: `${lang}-${clipHash(text, lang)}.m4a`. */
export function clipHash(text: string, lang: ClipLang): string {
  const { voice, use } = LINE_VOICE[lang];
  return digest(["eleven", ELEVEN_MODEL, VOICES[voice], JSON.stringify(VOICE_SETTINGS[use]), text]);
}

/** Content hash in a story clip's file name: `${lang}-${storyClipHash(text, lang, slug)}.m4a`. */
export function storyClipHash(text: string, lang: StoryLang, slug: string): string {
  return digest(["eleven", ELEVEN_MODEL, VOICES[storyVoice(slug)], JSON.stringify(VOICE_SETTINGS.story), lang, text]);
}

/** One clip from ElevenLabs, as MP3. Retries when busy. */
export async function elevenSpeak(text: string, voiceId: string, use: VoiceUse, key: string, format = "mp3_44100_128"): Promise<Buffer> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=${format}`, {
      method: "POST",
      headers: { "xi-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({ text, model_id: ELEVEN_MODEL, voice_settings: VOICE_SETTINGS[use] }),
    });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    const body = await res.text();
    if ((res.status === 429 && !body.includes("quota")) || res.status >= 500) {
      if (attempt < 5) {
        await new Promise((r) => setTimeout(r, 2500 * attempt));
        continue;
      }
    }
    throw new Error(`ElevenLabs ${res.status}: ${body.slice(0, 300)}`);
  }
}

/** A prayer line or verse in one language. */
export const speakLine = (text: string, lang: ClipLang, key: string) => {
  const { voice, use } = LINE_VOICE[lang];
  return elevenSpeak(text, VOICES[voice], use, key);
};

/** A part of a story, in its narrator's voice. */
export const speakStory = (text: string, slug: string, key: string) => elevenSpeak(text, VOICES[storyVoice(slug)], "story", key);

/** The ElevenLabs key: ELEVENLABS_API_KEY. */
export const ELEVEN_KEY_NAME = "ELEVENLABS_API_KEY";
