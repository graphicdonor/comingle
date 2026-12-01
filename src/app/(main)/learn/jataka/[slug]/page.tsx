import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { STORIES, getStory, storyArt } from "@/lib/learn/jataka";
import { StoryView } from "@/components/learn/jataka-views";
import { article, breadcrumbs, pageMeta } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";

export const dynamicParams = false;

export function generateStaticParams() {
  return STORIES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const story = getStory((await params).slug);
  if (!story) return {};
  const art = storyArt(story.slug);
  return pageMeta({
    title: `${story.title.en} — ${story.title.pi} (Jātaka ${story.number}) in Hindi & English`,
    description: `${story.summary.en} Read or listen in Hindi and English, with a painting and its lesson. ${story.summary.hi}`,
    path: `/learn/jataka/${story.slug}`,
    type: "article",
    ...(art && { image: { url: art, width: 960, height: 960, alt: `${story.title.en}, a painting from the ${story.title.pi}` } }),
  });
}

export default async function StoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const story = getStory(slug);
  if (!story) notFound();
  return (
    <>
      <JsonLd
        data={[
          breadcrumbs([
            ["Learn", "/learn"],
            ["Jātaka tales", "/learn/jataka"],
            [story.title.en, `/learn/jataka/${story.slug}`],
          ]),
          article({
            path: `/learn/jataka/${story.slug}`,
            headline: `${story.title.en} (${story.title.pi}, Jātaka ${story.number})`,
            description: story.summary.en,
            image: storyArt(story.slug) ?? undefined,
            about: ["Jātaka tales", "Buddhist stories"],
            isPartOf: { name: "Jātaka tales", path: "/learn/jataka" },
          }),
        ]}
      />
      <StoryView slug={slug} />
    </>
  );
}
