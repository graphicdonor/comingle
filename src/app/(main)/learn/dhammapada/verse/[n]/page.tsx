import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VERSES, getChapter, getVerse } from "@/lib/learn/dhammapada";
import { DhpVerseView } from "@/components/learn/dhammapada-views";
import { article, breadcrumbs, pageMeta } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";

export const dynamicParams = false;

export function generateStaticParams() {
  return VERSES.map((v) => ({ n: String(v.n) }));
}

export async function generateMetadata({ params }: { params: Promise<{ n: string }> }): Promise<Metadata> {
  const v = getVerse(Number((await params).n));
  if (!v) return {};
  return pageMeta({
    title: `Dhammapada Verse ${v.n}: “${firstLine(v.pi)}” — Meaning in Hindi & English`,
    description: `“${v.en}” ${v.hi ?? ""}`,
    path: `/learn/dhammapada/verse/${v.n}`,
    type: "article",
  });
}

/** The verse's opening words (up to the first pause), for titles. */
const firstLine = (pi: string[]) => pi[0].split(/[;,.:]/)[0].trim();

export default async function VersePage({ params }: { params: Promise<{ n: string }> }) {
  const n = Number((await params).n);
  const v = getVerse(n);
  if (!v) notFound();
  const c = getChapter(v.chapter)!;
  return (
    <>
      <JsonLd
        data={[
          breadcrumbs([
            ["Learn", "/learn"],
            ["Dhammapada", "/learn/dhammapada"],
            [`Chapter ${c.number}: ${c.title.en}`, `/learn/dhammapada/${c.number}`],
            [`Verse ${v.n}`, `/learn/dhammapada/verse/${v.n}`],
          ]),
          article({
            path: `/learn/dhammapada/verse/${v.n}`,
            headline: `Dhammapada verse ${v.n}: ${firstLine(v.pi)}`,
            description: v.en,
            about: ["Dhammapada", c.title.en],
            isPartOf: { name: "Dhammapada", path: "/learn/dhammapada", type: "Book" },
          }),
        ]}
      />
      <DhpVerseView n={n} />
    </>
  );
}
