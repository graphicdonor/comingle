import Image from "next/image";
import Link from "next/link";
import { STORIES, storyArt } from "@/lib/learn/jataka";

// The Jātaka paintings in two slow rows drifting opposite ways (pure CSS:
// "lp-marquee" in globals.css; pauses on hover, still for reduced motion,
// where the rows scroll by hand instead).

function Row({ stories, reverse = false }: { stories: typeof STORIES; reverse?: boolean }) {
  return (
    <div className="group overflow-x-auto [scrollbar-width:none] motion-safe:overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_6%,black_94%,transparent)]">
      <ul className={`flex w-max motion-safe:animate-[lp-marquee_var(--t)_linear_infinite] group-hover:[animation-play-state:paused] ${reverse ? "[animation-direction:reverse]" : ""}`} style={{ ["--t" as string]: `${stories.length * 7}s` }}>
        {/* Twice, so the loop is seamless; the copy is hidden from screen readers. */}
        {[0, 1].map((copy) =>
          stories.map((s) => {
            const art = storyArt(s.slug);
            if (!art) return null;
            return (
              <li key={`${copy}-${s.slug}`} aria-hidden={copy === 1 || undefined} className="pr-4 md:pr-5">
                <Link href={`/learn/jataka/${s.slug}`} tabIndex={copy === 1 ? -1 : undefined} className="block w-44 sm:w-52 md:w-60">
                  <span className="block overflow-hidden rounded-2xl ring-1 ring-white/10 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]">
                    <Image src={art} alt="" width={480} height={480} sizes="240px" className="aspect-square w-full object-cover transition-transform duration-700 hover:scale-105" />
                  </span>
                  <span className="mt-2.5 block text-sm font-semibold text-[#F7F2E8]">{s.title.en}</span>
                  <span lang="hi" className="block text-xs text-[#F7F2E8]/60">
                    {s.title.hi}
                  </span>
                </Link>
              </li>
            );
          }),
        )}
      </ul>
    </div>
  );
}

export function StoryGallery() {
  const withArt = STORIES.filter((s) => storyArt(s.slug));
  const half = Math.ceil(withArt.length / 2);
  return (
    <div className="space-y-6">
      <Row stories={withArt.slice(0, half)} />
      <Row stories={withArt.slice(half)} reverse />
    </div>
  );
}
