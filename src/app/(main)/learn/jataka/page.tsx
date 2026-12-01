import type { Metadata } from "next";
import { JatakaIndex } from "@/components/learn/jataka-views";
import { STORIES } from "@/lib/learn/jataka";
import { breadcrumbs, itemList, pageMeta } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";

export const metadata: Metadata = pageMeta({
  title: "Jātaka Tales in Hindi & English — Stories of the Buddha's Past Lives",
  description: `${STORIES.length} Jātaka stories retold simply in Hindi and English, each painted and narrated with its lesson: the Hare in the Moon, the Banyan Deer, the Monkey and the Crocodile and more. जातक कथाएँ हिन्दी में।`,
  path: "/learn/jataka",
});

export default function JatakaPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbs([
            ["Learn", "/learn"],
            ["Jātaka tales", "/learn/jataka"],
          ]),
          itemList("Jātaka tales", STORIES.map((s) => ({ name: `${s.title.en} (${s.title.pi})`, path: `/learn/jataka/${s.slug}` }))),
        ]}
      />
      <JatakaIndex />
    </>
  );
}
