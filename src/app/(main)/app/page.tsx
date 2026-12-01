import type { Metadata } from "next";
import { TodayView } from "@/components/companion/today-view";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = {
  ...pageMeta({
    title: "Today's Buddhist Practice — Daily Verse, Prayers & Meditation",
    description: "Your Buddhist practice for today: morning and evening prayers in Pali with Hindi and English meaning, a Dhammapada verse each day and a quiet meditation. Free, no sign-up, works offline.",
    path: "/app",
  }),
};

export default function TodayPage() {
  return (
    <>
      <h1 className="sr-only">Today&apos;s Buddhist practice: prayers, a daily Dhammapada verse and meditation</h1>
      <TodayView />
    </>
  );
}
