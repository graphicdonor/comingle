import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CHAPTERS, getChapter } from "@/lib/learn/dhammapada";
import { DhpChapterView } from "@/components/learn/dhammapada-views";
import { breadcrumbs, itemList, pageMeta } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";

export const dynamicParams = false;

export function generateStaticParams() {
  return CHAPTERS.map((c) => ({ chapter: String(c.number) }));
}

export async function generateMetadata({ params }: { params: Promise<{ chapter: string }> }): Promise<Metadata> {
  const c = getChapter(Number((await params).chapter));
  if (!c) return {};
  return pageMeta({
    title: `Dhammapada Chapter ${c.number}: ${c.title.en} (${c.pi}) — Verses ${c.from}–${c.to}`,
    description: c.intro
      ? `${c.intro.en} Verses ${c.from}–${c.to} in Pali, Hindi and English.`
      : `Dhammapada chapter ${c.number}, ${c.pi}: verses ${c.from}–${c.to} in Pali with Hindi and English translation.`,
    path: `/learn/dhammapada/${c.number}`,
  });
}

export default async function ChapterPage({ params }: { params: Promise<{ chapter: string }> }) {
  const n = Number((await params).chapter);
  const c = getChapter(n);
  if (!c) notFound();
  return (
    <>
      <JsonLd
        data={[
          breadcrumbs([
            ["Learn", "/learn"],
            ["Dhammapada", "/learn/dhammapada"],
            [`Chapter ${c.number}: ${c.title.en}`, `/learn/dhammapada/${c.number}`],
          ]),
          itemList(
            `Dhammapada chapter ${c.number}: ${c.title.en}`,
            Array.from({ length: c.to - c.from + 1 }, (_, i) => ({ name: `Dhammapada verse ${c.from + i}`, path: `/learn/dhammapada/verse/${c.from + i}` })),
          ),
        ]}
      />
      <DhpChapterView n={n} />
    </>
  );
}
