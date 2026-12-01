import type { Metadata } from "next";
import { LearnIndex } from "@/components/learn/learn-views";
import { breadcrumbs, itemList, pageMeta } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";
import { GUIDES } from "@/lib/learn/guides";

export const metadata: Metadata = pageMeta({
  title: "Learn Buddhist Practice — How to Pray, How to Sit, Jātaka & Dhammapada",
  description: "Beginner guides to Buddhist practice in Hindi and English: how to pray at home, how to sit for meditation, how to visit a temple, plus Jātaka tales and all 423 verses of the Dhammapada.",
  path: "/learn",
});

export default function LearnPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbs([["Learn", "/learn"]]),
          itemList("Learn Buddhist practice", [
            ...GUIDES.map((g) => ({ name: g.title.en, path: `/learn/${g.slug}` })),
            { name: "Jātaka tales", path: "/learn/jataka" },
            { name: "Dhammapada", path: "/learn/dhammapada" },
          ]),
        ]}
      />
      <LearnIndex />
    </>
  );
}
