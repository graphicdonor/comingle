import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { COMMENTARY_STORIES, commentaryArt, getCommentaryStory } from "@/lib/learn/dhammapada";
import { CommentaryStoryView } from "@/components/learn/dhammapada-views";
import { article, breadcrumbs, pageMeta } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";

export const dynamicParams = false;

export function generateStaticParams() {
  return COMMENTARY_STORIES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const s = getCommentaryStory((await params).slug);
  if (!s) return {};
  const art = commentaryArt(s.slug);
  return pageMeta({
    title: `${s.title.en} — The Story of Dhammapada ${s.verses.join(", ")}`,
    description: `${s.summary.en} ${s.summary.hi}`,
    path: `/learn/dhammapada/stories/${s.slug}`,
    type: "article",
    ...(art && { image: { url: art, width: 960, height: 960, alt: s.title.en } }),
  });
}

export default async function CommentaryStoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = getCommentaryStory(slug);
  if (!s) notFound();
  return (
    <>
      <JsonLd
        data={[
          breadcrumbs([
            ["Learn", "/learn"],
            ["Dhammapada", "/learn/dhammapada"],
            ["Stories", "/learn/dhammapada/stories"],
            [s.title.en, `/learn/dhammapada/stories/${s.slug}`],
          ]),
          article({
            path: `/learn/dhammapada/stories/${s.slug}`,
            headline: `${s.title.en}: the story of Dhammapada ${s.verses.join(", ")}`,
            description: s.summary.en,
            image: commentaryArt(s.slug) ?? undefined,
            about: ["Dhammapada", "Buddhist stories"],
            isPartOf: { name: "Stories behind the Dhammapada", path: "/learn/dhammapada/stories" },
          }),
        ]}
      />
      <CommentaryStoryView slug={slug} />
    </>
  );
}
