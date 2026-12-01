"use client";
import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useJourneySound } from "./sound";

// One day under the Bodhi tree: the opening of the landing page. A sticky,
// full-screen time-lapse film of one valley, from before dawn to night, that
// the reader moves through by scrolling: the scroll position picks the frame.
// The chapter text (real, indexable HTML) changes in place, and at the end the
// rest of the page slides up over the scene.
//
// The film (public/landing/day/day-1080.mp4 for large screens, ~6 MB, and
// day-720.mp4 for phones and small windows, ~3.5 MB; a keyframe every 6
// frames so seeking is quick) is downloaded whole and played from memory. Until it
// arrives, and for reduced motion or data saver, five stills taken from it
// crossfade instead.

const SRC = "/landing/day/";
const N = 5;
/** The film's frame (at 24 fps) for each chapter: dawn, sunrise, midday, dusk, night. */
const CHAPTER_FRAMES = [16, 42, 72, 118, 182];
const FPS = 24;
/** On a first visit the light breathes at least this long (ms from page start). */
const BREATH_MS = 1600;

const ramp = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));

/** The film's time (s) at scroll progress v (0–1 across the chapters). */
function timeAt(v: number) {
  const x = Math.min(1, Math.max(0, v)) * (N - 1);
  const i = Math.min(N - 2, Math.floor(x));
  const f = CHAPTER_FRAMES[i] + (CHAPTER_FRAMES[i + 1] - CHAPTER_FRAMES[i]) * (x - i);
  return f / FPS;
}

/** On phones the frame is cropped to the Bodhi tree, on the right. */
const FIT = "absolute inset-0 h-full w-full object-cover object-[84%_50%] md:object-center";

const Still = memo(function Still({ i, q }: { i: number; q: MotionValue<number> }) {
  // Stacked in order; each fades in over the one before as its chapter nears.
  const opacity = useTransform(q, (v) => (i === 0 ? 1 : ramp(v * (N - 1), i - 1, i)));
  return (
    <motion.img
      src={`${SRC}chapter-${i + 1}.webp`}
      alt=""
      draggable={false}
      decoding="async"
      fetchPriority={i === 0 ? "high" : "low"}
      className={FIT}
      style={{ opacity }}
    />
  );
});

/** The film, scrubbed by the scroll. Shown once it has fully downloaded. */
function Film({ q }: { q: MotionValue<number> }) {
  const video = useRef<HTMLVideoElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    const abort = new AbortController();
    let url = "";
    let raf = 0;
    let running = false;
    let seeking = false;
    let cur = timeAt(q.get());

    const tick = () => {
      raf = requestAnimationFrame(tick);
      // Ease toward the scroll position, so fast flicks still glide.
      const target = timeAt(q.get());
      cur += (target - cur) * 0.14;
      if (Math.abs(target - cur) < 0.004) cur = target;
      if (!seeking && el.readyState >= 1 && Math.abs(el.currentTime - cur) > 0.5 / FPS) {
        seeking = true;
        el.currentTime = cur;
      }
    };
    const start = () => {
      if (running || document.hidden) return;
      running = true;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const onSeeked = () => {
      seeking = false;
      setShown(true);
    };
    el.addEventListener("seeked", onSeeked);

    // The sharper film only where it shows: a wide window on a large screen.
    const big = window.innerWidth >= 768 && window.innerWidth * window.devicePixelRatio >= 1280;
    fetch(`${SRC}${big ? "day-1080" : "day-720"}.mp4`, { signal: abort.signal })
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((blob) => {
        url = URL.createObjectURL(blob);
        el.src = url;
        // iOS only decodes a video that has been played once (muted is allowed).
        el.play()
          .then(() => el.pause())
          .catch(() => {})
          .finally(() => {
            seeking = true;
            el.currentTime = cur;
            start();
          });
      })
      .catch(() => {
        // Stay on the stills.
      });

    // Only follow the scroll while the scene is on screen.
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()));
    io.observe(el);
    const onVisibility = () => (document.hidden ? stop() : el.getBoundingClientRect().bottom > 0 && start());
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      abort.abort();
      stop();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      el.removeEventListener("seeked", onSeeked);
      el.removeAttribute("src");
      if (url) URL.revokeObjectURL(url);
    };
  }, [q]);

  return (
    <video
      ref={video}
      aria-hidden
      muted
      playsInline
      disablePictureInPicture
      preload="none"
      className={`${FIT} transition-opacity duration-700 ${shown ? "opacity-100" : "opacity-0"}`}
    />
  );
}

/** The valley across the day: stills, with the film over them when it can play. */
const Scene = memo(function Scene({ q, film }: { q: MotionValue<number>; film: boolean }) {
  // A slow pull back across the day.
  const scale = useTransform(q, (v) => (film ? 1.08 - 0.08 * v : 1));
  return (
    <div className="absolute inset-0 bg-[#0B1226]" aria-hidden>
      <motion.div className="absolute inset-0 origin-[50%_60%] md:origin-[75%_62%]" style={{ scale }}>
        {Array.from({ length: N }, (_, i) => (
          <Still key={i} i={i} q={q} />
        ))}
        {film && <Film q={q} />}
      </motion.div>
      <Shade />
    </div>
  );
});

/** Shade so the words stay readable over the scenery. */
function Shade() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,rgba(10,8,20,0.9)_0%,rgba(10,8,20,0.7)_40%,rgba(10,8,20,0.25)_64%,transparent_80%)] md:bg-[radial-gradient(ellipse_60%_64%_at_22%_56%,rgba(10,8,20,0.66)_0%,rgba(10,8,20,0.32)_52%,transparent_100%)]"
    />
  );
}

/** Reduced motion or data saver: the stills only. */
function wantsLite() {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return Boolean(c?.saveData) || /(^|-)2g$/.test(c?.effectiveType ?? "");
}

export interface Chapter {
  id: string;
  label: string;
  labelHi: string;
  content: ReactNode;
}

function ChapterText({ chapter, i, q, still }: { chapter: Chapter; i: number; q: MotionValue<number>; still: boolean }) {
  const c = i / (N - 1);
  const opacity = useTransform(q, (v) => 1 - ramp(Math.abs(v - c) * (N - 1), 0.2, 0.42));
  const y = useTransform(q, (v) => (still ? 0 : (c - v) * (N - 1) * 70));
  const visibility = useTransform(opacity, (o) => (o < 0.02 ? "hidden" : "visible"));
  return (
    <motion.div id={chapter.id} className="absolute inset-0 flex items-end md:items-center" style={{ opacity, y, visibility }}>
      <div className={`mx-auto w-full max-w-6xl px-5 pb-24 pr-14 sm:px-8 md:pb-0 md:pr-40 ${i === 0 ? "j-enter" : ""}`} style={{ ["--d" as string]: "0.7s", ["--rise" as string]: "24px" }}>
        <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E9BE73]">
          <span className="tabular-nums">{String(i + 1).padStart(2, "0")}</span>
          <span aria-hidden className="h-px w-8 bg-[#E9BE73]/70" />
          {chapter.label}
          <span lang="hi" className="normal-case tracking-normal text-[#F7F2E8]/70">
            {chapter.labelHi}
          </span>
        </p>
        <div className="mt-4 max-w-xl text-[#F7F2E8]">{chapter.content}</div>
      </div>
    </motion.div>
  );
}

export function Journey({ chapters }: { chapters: Chapter[] }) {
  const container = useRef<HTMLElement>(null);
  const reduce = useReducedMotion() ?? false;
  const [active, setActive] = useState(0);
  // The film unless reduced motion or data saver asks for less; decided in
  // the browser, so the stills render first either way.
  const [film, setFilm] = useState(false);
  const [ready, setReady] = useState(false);
  const sound = useJourneySound(active);

  // The section is one screen per chapter plus one more, over which the
  // rest of the page slides up; the chapters use all but that last screen.
  const { scrollYProgress } = useScroll({ target: container, offset: ["start start", "end end"] });
  const q = useTransform(scrollYProgress, (v) => Math.min(1, (v * N) / (N - 1)));
  useMotionValueEvent(q, "change", (v) => setActive(Math.round(v * (N - 1))));

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- needs the browser
    setFilm(!reduce && !wantsLite());
  }, [reduce]);

  // Open the way in once the first still is in, after at least one breath
  // on a first visit (none on a return within the session); never wait
  // more than 4 s.
  useEffect(() => {
    let still = false;
    let held = false;
    const open = () => still && held && setReady(true);
    let again = false;
    try {
      again = sessionStorage.getItem("wp:arrived") === "1";
      sessionStorage.setItem("wp:arrived", "1");
    } catch {
      // Storage blocked: treat as a first visit.
    }
    const img = new Image();
    img.onload = img.onerror = () => {
      still = true;
      open();
    };
    img.src = `${SRC}chapter-1.webp`;
    const hold = setTimeout(() => {
      held = true;
      open();
    }, again ? 0 : Math.max(0, BREATH_MS - performance.now()));
    const cap = setTimeout(() => setReady(true), 4000);
    return () => {
      clearTimeout(hold);
      clearTimeout(cap);
    };
  }, []);

  const goTo = (i: number) => {
    const el = container.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + i * window.innerHeight, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <section ref={container} id="journey" aria-label="One day of practice" className="relative bg-[#141A33]" style={{ height: `${(N + 1) * 100}svh` }}>
      <div className={`sticky top-0 h-svh overflow-hidden ${ready ? "j-ready" : ""}`}>
        <Scene q={q} film={film} />

        {chapters.map((c, i) => (
          <ChapterText key={c.id} chapter={c} i={i} q={q} still={reduce} />
        ))}

        <nav aria-label="Chapters" className="absolute right-4 top-1/2 -translate-y-1/2 md:right-8">
          <ol className="flex flex-col gap-4">
            {chapters.map((c, i) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => goTo(i)}
                  aria-current={i === active ? "step" : undefined}
                  className="group flex items-center justify-end gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F7F2E8]/70 hover:text-[#F7F2E8]"
                >
                  <span className={`hidden md:inline transition-opacity duration-500 ${i === active ? "text-[#F7F2E8] opacity-100" : "opacity-0 group-hover:opacity-100"}`}>{c.label}</span>
                  <span className={`block rounded-full border transition-all duration-500 ${i === active ? "h-3 w-3 border-[#E9BE73] bg-[#E9BE73]" : "h-2.5 w-2.5 border-[#F7F2E8]/60"}`} />
                  <span className="sr-only md:hidden">{c.label}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <button
          type="button"
          onClick={sound.toggle}
          aria-pressed={sound.on}
          className="absolute bottom-5 right-4 inline-flex items-center gap-2 rounded-full border border-[#F7F2E8]/25 bg-black/20 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F7F2E8]/85 backdrop-blur-sm hover:text-[#F7F2E8] md:right-8"
        >
          <span className={`flex h-3 items-end gap-[2px] ${sound.on ? "j-eq" : ""}`} aria-hidden>
            {[0, 1, 2].map((i) => (
              <span key={i} className="block w-[2px] rounded-full bg-current" style={{ height: sound.on ? undefined : 3 + i * 2, animationDelay: `${i * 0.15}s` }} />
            ))}
          </span>
          {sound.on ? "Sound on" : "Sound off"}
        </button>
      </div>

      {/* One breath while the scenery loads: a point of light breathes in
          the dark; when the valley is ready it swells into the dawn sun and
          a window opens out of it onto the scene ("Loader" in globals.css). */}
      <div aria-hidden className={`j-curtain fixed inset-0 z-50 bg-[#0B1226] ${ready ? "j-open pointer-events-none" : ""}`}>
        <div className="absolute left-1/2 top-[45%] -translate-x-1/2 -translate-y-1/2">
          <div className="j-dawn relative flex h-16 w-16 items-center justify-center">
            <span className="j-halo absolute rounded-full" />
            <span className="j-ripple absolute rounded-full" />
            <span className="j-ripple j-ripple-2 absolute rounded-full" />
            <span className="j-orb absolute rounded-full" />
          </div>
        </div>
        <p className="j-breath absolute inset-x-0 top-[calc(45%+72px)] grid place-items-center text-[11px] font-semibold uppercase tracking-[0.32em] text-[#F7F2E8]/75">
          <span className="j-in col-start-1 row-start-1">
            Breathe in <span lang="hi" className="ml-2 normal-case tracking-normal text-[#E9BE73]/90">साँस लें</span>
          </span>
          <span className="j-out col-start-1 row-start-1">
            Breathe out <span lang="hi" className="ml-2 normal-case tracking-normal text-[#E9BE73]/90">साँस छोड़ें</span>
          </span>
        </p>
      </div>
    </section>
  );
}
