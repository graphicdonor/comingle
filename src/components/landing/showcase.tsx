"use client";
import Image from "next/image";
import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Device } from "./device";

// The app on three phones under the dusk sky. When the stage comes into view
// the side phones turn toward the reader and the centre phone rises, once,
// then everything holds still: animating 3D tilts on every scroll frame made
// the screenshots shimmer as the browser re-drew them at each new angle.

const EASE = [0.16, 1, 0.3, 1] as const;

function Chip({ delay, className, children }: { delay: number; className: string; children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.9, delay, ease: EASE }}
      className={`absolute z-20 items-center gap-2 rounded-full border border-white/15 bg-[#1E1117]/90 px-4 py-2 text-[13px] font-semibold text-[#F7F2E8] shadow-[0_10px_30px_-12px_rgba(0,0,0,0.6)] ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function Showcase() {
  const reduce = useReducedMotion() ?? false;
  // Resting pose, and where each phone starts from.
  const side = (dir: 1 | -1) => ({
    rest: { rotateY: 14 * dir, rotateZ: -3 * dir, y: 30 },
    from: reduce ? { rotateY: 14 * dir, rotateZ: -3 * dir, y: 30 } : { rotateY: 36 * dir, rotateZ: -3 * dir, y: 110, opacity: 0 },
  });
  const left = side(1);
  const right = side(-1);
  const enter = (delay: number) => ({ duration: reduce ? 0 : 1.3, delay: reduce ? 0 : delay, ease: EASE });
  const view = { once: true, amount: 0.35 } as const;

  return (
    <div className="relative h-[470px] overflow-hidden rounded-[2rem] bg-[#170D14] sm:h-[580px] md:h-[660px] md:rounded-[2.75rem]">
      <Image src="/landing/day/chapter-4.webp" alt="" fill sizes="(min-width: 1152px) 1152px, 100vw" className="object-cover object-[70%_50%] opacity-70" />
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(23,13,20,0.2)_0%,rgba(23,13,20,0.55)_55%,rgba(23,13,20,0.9)_100%)]" />
      <div aria-hidden className="absolute left-1/2 top-[38%] h-[70%] w-[70%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(233,190,115,0.45),transparent)]" />

      <div className="absolute inset-x-0 top-12 flex items-start justify-center [perspective:1600px] md:top-16">
        <motion.div initial={left.from} whileInView={{ ...left.rest, opacity: 1 }} viewport={view} transition={enter(0.15)} style={{ transformOrigin: "100% 50%" }} className="relative z-0 -mr-10 w-[150px] shrink-0 sm:w-[200px] md:-mr-12 md:w-[250px]">
          <Device screen="session" alt="A guided morning practice showing Buddha Vandanā with its Hindi meaning" sizes="(min-width: 768px) 250px, 40vw" />
        </motion.div>
        <motion.div initial={reduce ? false : { y: 120, opacity: 0 }} whileInView={{ y: 0, opacity: 1 }} viewport={view} transition={enter(0)} className="relative z-10 w-[205px] shrink-0 sm:w-[260px] md:w-[310px]">
          <Device screen="today" alt="WePray Today screen with the morning practice under the Bodhi tree" sizes="(min-width: 768px) 310px, 55vw" />
        </motion.div>
        <motion.div initial={right.from} whileInView={{ ...right.rest, opacity: 1 }} viewport={view} transition={enter(0.15)} style={{ transformOrigin: "0% 50%" }} className="relative z-0 -ml-10 w-[150px] shrink-0 sm:w-[200px] md:-ml-12 md:w-[250px]">
          <Device screen="dhamma" alt="Dhammapada verse 5 in Pali with English and Hindi translation" sizes="(min-width: 768px) 250px, 40vw" />
        </motion.div>
      </div>

      <Chip delay={0.7} className="left-[5%] top-[16%] hidden md:flex">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E9BE73] text-[10px] text-[#3A1418]">▶</span>
        Listen: AI narration in Pali
      </Chip>
      <Chip delay={0.85} className="right-[5%] top-[24%] hidden md:flex">
        <span lang="hi">पालि</span> · <span lang="hi">हिन्दी</span> · English
      </Chip>
      <Chip delay={1} className="bottom-[18%] left-[7%] flex">
        <span className="h-2 w-2 rounded-full bg-[#9FD39A] shadow-[0_0_8px_#9FD39A]" /> Works offline
      </Chip>
      <Chip delay={1.15} className="bottom-[10%] right-[6%] hidden sm:flex">
        Free · No ads · No sign-up
      </Chip>
    </div>
  );
}
