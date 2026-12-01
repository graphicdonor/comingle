import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-url";
import { GUIDES } from "@/lib/learn/guides";
import { PRAYERS } from "@/lib/practice/prayers";
import { STORIES, storyArt } from "@/lib/learn/jataka";
import { CHAPTERS, COMMENTARY_STORIES, VERSES, commentaryArt } from "@/lib/learn/dhammapada";

// Only the practice companion's public pages; suppressed features
// (src/lib/features.ts) redirect and are left out.
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "weekly", priority: 1, images: [`${SITE_URL}/og/wepray.jpg`] },
    { url: `${SITE_URL}/app`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/practice`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    ...PRAYERS.map((p) => ({
      url: `${SITE_URL}/practice/${p.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    { url: `${SITE_URL}/meditate`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/learn`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    ...GUIDES.map((g) => ({
      url: `${SITE_URL}/learn/${g.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    { url: `${SITE_URL}/learn/jataka`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    ...STORIES.map((s) => {
      const art = storyArt(s.slug);
      return {
        url: `${SITE_URL}/learn/jataka/${s.slug}`,
        lastModified: now,
        changeFrequency: "monthly" as const,
        priority: 0.6,
        ...(art && { images: [`${SITE_URL}${art}`] }),
      };
    }),
    { url: `${SITE_URL}/learn/dhammapada`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    ...CHAPTERS.map((c) => ({ url: `${SITE_URL}/learn/dhammapada/${c.number}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.7 })),
    ...VERSES.map((v) => ({ url: `${SITE_URL}/learn/dhammapada/verse/${v.n}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.6 })),
    { url: `${SITE_URL}/learn/dhammapada/stories`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    ...COMMENTARY_STORIES.map((s) => {
      const art = commentaryArt(s.slug);
      return { url: `${SITE_URL}/learn/dhammapada/stories/${s.slug}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.6, ...(art && { images: [`${SITE_URL}${art}`] }) };
    }),
  ];
}
