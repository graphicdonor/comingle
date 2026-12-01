import { paliToDevanagari } from "@/lib/practice/pali-devanagari";
import type { DhpVerse } from "./dhammapada";

// What is read aloud for a Dhammapada verse, in each language: the Pali in
// Devanagari (pronounced far more accurately than romanised Pali), the Hindi
// translation when there is one, and Müller's English. Shared by the
// generator (scripts/generate-verse-audio.ts) and the build's clip map.

export function verseTexts(v: DhpVerse): ["pi" | "hi" | "en", string][] {
  const out: ["pi" | "hi" | "en", string][] = [["pi", paliToDevanagari(v.pi.join(" "))]];
  if (v.hi) out.push(["hi", v.hi]);
  out.push(["en", v.en]);
  return out;
}
