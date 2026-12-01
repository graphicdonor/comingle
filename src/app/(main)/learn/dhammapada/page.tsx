import type { Metadata } from "next";
import { DhpHome } from "@/components/learn/dhammapada-views";
import { abs, breadcrumbs, pageMeta } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";
import { CHAPTERS, VERSE_COUNT } from "@/lib/learn/dhammapada";

export const metadata: Metadata = pageMeta({
  title: "Dhammapada in Hindi & English — All 423 Verses with Pali and Meaning",
  description: "Read the Dhammapada, the Buddha's teaching in 423 verses and 26 chapters: the Pali text with Hindi and English translation, a short explanation of every verse and the stories behind them. धम्मपद हिन्दी में।",
  path: "/learn/dhammapada",
});

export default function DhammapadaPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbs([
            ["Learn", "/learn"],
            ["Dhammapada", "/learn/dhammapada"],
          ]),
          {
            "@type": "Book",
            "@id": `${abs("/learn/dhammapada")}#book`,
            name: "Dhammapada",
            alternateName: "धम्मपद",
            url: abs("/learn/dhammapada"),
            inLanguage: ["pi", "en", "hi"],
            description: `The Buddha's teaching in ${VERSE_COUNT} verses and ${CHAPTERS.length} chapters, in Pali with Hindi and English translation.`,
            isAccessibleForFree: true,
            hasPart: CHAPTERS.map((c) => ({ "@type": "Chapter", name: `${c.title.en} (${c.pi})`, position: c.number, url: abs(`/learn/dhammapada/${c.number}`) })),
          },
        ]}
      />
      <DhpHome />
    </>
  );
}
