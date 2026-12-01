"use client";
import { useEffect, useRef, useState } from "react";
import verseClips from "@/lib/cms/verse-clips.json";

// "Listen" for a Dhammapada verse: the Pali chanted, then the translation in
// the reader's language, from clips made ahead of time
// (scripts/generate-verse-audio.ts). The voices are AI-generated and labelled.

type Lang = "pi" | "hi" | "en";
const CLIPS = verseClips as Record<string, Partial<Record<Lang, { src: string }>>>;

export function verseClipUrls(n: number): string[] {
  return Object.values(CLIPS[n] ?? {}).map((c) => c.src);
}

export function useVerseVoice(n: number, lang: "hi" | "en") {
  const order = ([("pi" as Lang), lang] as Lang[]).filter((l) => CLIPS[n]?.[l]);
  const [playing, setPlaying] = useState<Lang | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const run = useRef(0);

  const stop = () => {
    run.current++;
    if (audio.current) {
      audio.current.onended = audio.current.onerror = null;
      audio.current.pause();
    }
    setPlaying(null);
  };

  const play = () => {
    stop();
    const token = run.current;
    const a = (audio.current ??= new Audio());
    const go = (i: number) => {
      if (token !== run.current) return;
      const l = order[i];
      if (!l) return setPlaying(null);
      setPlaying(l);
      a.src = CLIPS[n][l]!.src;
      a.onended = () => {
        // A breath between the chant and its meaning.
        setTimeout(() => go(i + 1), 600);
      };
      a.onerror = () => go(i + 1);
      a.play().catch(() => setPlaying(null));
    };
    go(0);
  };

  // Stop when leaving the verse.
  useEffect(() => stop, [n]);

  return { available: order.length > 0, playing, play, stop };
}
