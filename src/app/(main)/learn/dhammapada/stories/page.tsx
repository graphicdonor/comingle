import type { Metadata } from "next";
import { CommentaryIndex } from "@/components/learn/dhammapada-views";
import { breadcrumbs, itemList, pageMeta } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";
import { COMMENTARY_STORIES } from "@/lib/learn/dhammapada";

export const metadata: Metadata = pageMeta({
  title: "Stories Behind the Dhammapada — Kisā Gotamī, Aṅgulimāla, Paṭācārā",
  description: "Stories from the Dhammapada Commentary, retold in Hindi and English with narration: why the Buddha spoke each verse. धम्मपद-अट्ठकथा की कथाएँ।",
  path: "/learn/dhammapada/stories",
});

export default function CommentaryStoriesPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbs([
            ["Learn", "/learn"],
            ["Dhammapada", "/learn/dhammapada"],
            ["Stories", "/learn/dhammapada/stories"],
          ]),
          itemList("Stories behind the Dhammapada verses", COMMENTARY_STORIES.map((s) => ({ name: s.title.en, path: `/learn/dhammapada/stories/${s.slug}` }))),
        ]}
      />
      <CommentaryIndex />
    </>
  );
}
