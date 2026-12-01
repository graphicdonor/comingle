import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site-url";

// Search and sharing metadata for the public pages, in one place:
// - pageMeta(): title, a description clipped to what search results show,
//   the canonical URL and the share card (WhatsApp, Facebook, X), so every
//   page shares with its own URL and a real image.
// - Structured data helpers (schema.org), rendered by <JsonLd>.

export const SITE_NAME = "WePray";

/** The default share image: the valley at dusk with the name (public/og). */
export const OG_IMAGE = {
  url: "/og/wepray.jpg",
  width: 1200,
  height: 630,
  alt: "WePray: Buddhist prayers in Pali with Hindi and English meaning, under the Bodhi tree at dusk",
};

/** Shortens text to fit a search result snippet, at a word boundary. */
export function clip(text: string, max = 158): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:—–-]+$/, "")}…`;
}

export function pageMeta({
  title,
  description,
  path,
  image,
  type = "website",
  keywords,
}: {
  /** Full title, without the site name (added here). */
  title: string;
  description: string;
  path: string;
  image?: { url: string; width: number; height: number; alt: string };
  type?: "website" | "article";
  keywords?: string[];
}): Metadata {
  const desc = clip(description);
  const images = [image ?? OG_IMAGE];
  return {
    title: { absolute: `${title} | ${SITE_NAME}` },
    description: desc,
    ...(keywords && { keywords }),
    alternates: { canonical: path },
    openGraph: { type, siteName: SITE_NAME, locale: "en_IN", alternateLocale: ["hi_IN"], title, description: desc, url: path, images },
    twitter: { card: "summary_large_image", title, description: desc, images: images.map((i) => i.url) },
  };
}

export const abs = (path: string) => `${SITE_URL}${path}`;

/** The site's publisher, referenced by the other entries. */
export const ORGANIZATION = {
  "@type": "Organization",
  "@id": `${SITE_URL}/#org`,
  name: SITE_NAME,
  url: SITE_URL,
  logo: abs("/icons/icon-512.png"),
  sameAs: ["https://play.google.com/store/apps/details?id=in.wepray.app"],
};

export type Crumb = [name: string, path: string];

export function breadcrumbs(crumbs: Crumb[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [["Home", "/"] as Crumb, ...crumbs].map(([name, path], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      item: abs(path),
    })),
  };
}

/** A readable page (prayer, guide, story, verse) as a schema.org Article. */
export function article({
  path,
  headline,
  description,
  image,
  about,
  isPartOf,
}: {
  path: string;
  headline: string;
  description: string;
  image?: string;
  about?: string[];
  isPartOf?: { name: string; path: string; type?: string };
}) {
  return {
    "@type": "Article",
    "@id": `${abs(path)}#article`,
    mainEntityOfPage: abs(path),
    headline: headline.slice(0, 110),
    description: clip(description, 300),
    inLanguage: ["en", "hi", "pi"],
    image: abs(image ?? OG_IMAGE.url),
    author: { "@id": ORGANIZATION["@id"] },
    publisher: ORGANIZATION,
    isAccessibleForFree: true,
    ...(about && { about: about.map((name) => ({ "@type": "Thing", name })) }),
    ...(isPartOf && { isPartOf: { "@type": isPartOf.type ?? "CollectionPage", name: isPartOf.name, url: abs(isPartOf.path) } }),
  };
}

/** A list page: its items in order. */
export function itemList(name: string, items: { name: string; path: string }[]) {
  return {
    "@type": "ItemList",
    name,
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, url: abs(it.path) })),
  };
}
