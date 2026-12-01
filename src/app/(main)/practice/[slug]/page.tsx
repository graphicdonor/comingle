import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { T } from "@/lib/i18n/use-t";
import { PRAYERS, getPrayer } from "@/lib/practice/prayers";
import { PrayerReader } from "@/components/practice/prayer-reader";
import { article, breadcrumbs, pageMeta } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";

export const dynamicParams = false;

export function generateStaticParams() {
  return PRAYERS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const prayer = getPrayer((await params).slug);
  if (!prayer) return {};
  return pageMeta({
    title: `${prayer.title.pi} (${prayer.title.en}) — Pali with Hindi & English Meaning`,
    description: `${prayer.title.pi} (${prayer.title.hi}): ${prayer.summary.en} Read it in Pali with its Hindi and English meaning, listen line by line, and learn to pronounce it.`,
    path: `/practice/${prayer.slug}`,
    type: "article",
  });
}

export default async function PrayerPage({ params }: { params: Promise<{ slug: string }> }) {
  const prayer = getPrayer((await params).slug);
  if (!prayer) notFound();

  return (
    <div>
      <JsonLd
        data={[
          breadcrumbs([
            ["Prayers", "/practice"],
            [prayer.title.pi, `/practice/${prayer.slug}`],
          ]),
          article({
            path: `/practice/${prayer.slug}`,
            headline: `${prayer.title.pi} (${prayer.title.en}) in Pali with Hindi and English meaning`,
            description: prayer.summary.en,
            about: ["Buddhist prayer", "Pali chanting", prayer.title.pi],
            isPartOf: { name: "Buddhist prayers in Pali", path: "/practice" },
          }),
        ]}
      />
      <Link href="/practice" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6D252C] mb-4">
        <ArrowLeft className="h-4 w-4" /> <T k="nav.prayers" />
      </Link>
      <PrayerReader prayer={prayer} />
    </div>
  );
}
