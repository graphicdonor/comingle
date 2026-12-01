import type { Metadata } from "next";
import { MEDITATIONS, MEDITATION_DURATIONS, type MeditationPractice } from "@/lib/practice/meditations";
import { MeditationTimer } from "@/components/practice/meditation-timer";
import { breadcrumbs, pageMeta } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";

export const metadata: Metadata = pageMeta({
  title: "Buddhist Meditation for Beginners — Ānāpānasati, Mettā & Walking",
  description: "Free guided Buddhist meditation: mindful breathing (ānāpānasati), loving-kindness (mettā), compassion, body awareness and walking meditation, 3 to 20 minutes, with a soft bell. In Hindi and English.",
  path: "/meditate",
});

export default async function MeditatePage({ searchParams }: { searchParams: Promise<{ practice?: string; minutes?: string }> }) {
  const { practice, minutes } = await searchParams;
  const practiceId = MEDITATIONS.some((m) => m.id === practice) ? (practice as MeditationPractice["id"]) : "breathing";
  const mins = Number(minutes);
  const initialMinutes = (MEDITATION_DURATIONS as readonly number[]).includes(mins) ? mins : 5;

  return (
    <>
      <JsonLd data={[breadcrumbs([["Meditate", "/meditate"]])]} />
      <MeditationTimer initialPractice={practiceId} initialMinutes={initialMinutes} />
    </>
  );
}
