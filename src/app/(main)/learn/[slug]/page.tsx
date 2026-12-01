import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GUIDES, getGuide } from "@/lib/learn/guides";
import { GuideView } from "@/components/learn/learn-views";
import { article, breadcrumbs, pageMeta } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";

export const dynamicParams = false;

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const guide = getGuide((await params).slug);
  if (!guide) return {};
  return pageMeta({
    title: `${guide.title.en} (${guide.title.hi}) — A Beginner's Guide to Buddhist Practice`,
    description: `${guide.summary.en} Illustrated step by step, in Hindi and English. ${guide.summary.hi}`,
    path: `/learn/${guide.slug}`,
    type: "article",
  });
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) notFound();
  return (
    <>
      <JsonLd
        data={[
          breadcrumbs([
            ["Learn", "/learn"],
            [guide.title.en, `/learn/${guide.slug}`],
          ]),
          article({
            path: `/learn/${guide.slug}`,
            headline: `${guide.title.en}: a beginner's guide`,
            description: guide.summary.en,
            about: ["Buddhist practice", "Meditation"],
            isPartOf: { name: "Learn", path: "/learn" },
          }),
        ]}
      />
      <GuideView slug={slug} />
    </>
  );
}
