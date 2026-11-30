"use client";
import Image from "next/image";
import { useRef, type ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { Device } from "./device";

// The app on three phones under the dusk sky: as the stage scrolls into view
// the side phones turn toward the reader and the centre phone rises, with
// small notes floating at different depths. Still for reduced motion.

function Chip({ y, className, children }: { y: MotionValue<number>; className: string; children: ReactNode }) {
  return (
    <motion.div
      style={{ y }}
      className={`absolute z-20 items-center gap-2 rounded-full border border-white/15 bg-[#1E1117]/75 px-4 py-2 text-[13px] font-semibold text-[#F7F2E8] shadow-[0_10px_30px_-12px_rgba(0,0,0,0.6)] backdrop-blur-md ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function Showcase() {
  const stage = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll({ target: stage, offset: ["start end", "end start"] });
  const p = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.4 });
  const k = reduce ? 0 : 1;
  // Entrance over the first half of the stage's pass, depth over all of it.
  const turn = useTransform(p, [0, 0.55], [14 + 24 * k, 14]);
  const turnBack = useTransform(turn, (v) => -v);
  const sideY = useTransform(p, [0, 0.55], [30 + 60 * k, 30]);
  const centreY = useTransform(p, [0, 0.55], [120 * k, 0]);
  const near = useTransform(p, [0, 1], [110 * k, -30 * k]);
  const far = useTransform(p, [0, 1], [50 * k, -10 * k]);

  return (
    <div ref={stage} className="relative h-[470px] overflow-hidden rounded-[2rem] bg-[#170D14] sm:h-[580px] md:h-[660px] md:rounded-[2.75rem]">
      <Image src="/landing/day/chapter-4.webp" alt="" fill sizes="(min-width: 1152px) 1152px, 100vw" className="object-cover object-[70%_50%] opacity-70" />
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(23,13,20,0.2)_0%,rgba(23,13,20,0.55)_55%,rgba(23,13,20,0.9)_100%)]" />
      <div aria-hidden className="absolute left-1/2 top-[38%] h-[70%] w-[70%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(233,190,115,0.45),transparent)]" />

      <div className="absolute inset-x-0 top-12 flex items-start justify-center [perspective:1600px] md:top-16">
        <motion.div style={{ rotateY: turn, rotateZ: -3, y: sideY, transformOrigin: "100% 50%" }} className="relative z-0 -mr-10 w-[150px] shrink-0 sm:w-[200px] md:-mr-12 md:w-[250px]">
          <Device screen="session" alt="A guided morning practice showing Buddha Vandanā with its Hindi meaning" sizes="(min-width: 768px) 250px, 40vw" />
        </motion.div>
        <motion.div style={{ y: centreY }} className="relative z-10 w-[205px] shrink-0 sm:w-[260px] md:w-[310px]">
          <Device screen="today" alt="WePray Today screen with the morning practice under the Bodhi tree" sizes="(min-width: 768px) 310px, 55vw" />
        </motion.div>
        <motion.div style={{ rotateY: turnBack, rotateZ: 3, y: sideY, transformOrigin: "0% 50%" }} className="relative z-0 -ml-10 w-[150px] shrink-0 sm:w-[200px] md:-ml-12 md:w-[250px]">
          <Device screen="dhamma" alt="Dhammapada verse 5 in Pali with English and Hindi translation" sizes="(min-width: 768px) 250px, 40vw" />
        </motion.div>
      </div>

      <Chip y={near} className="left-[5%] top-[16%] hidden md:flex">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E9BE73] text-[10px] text-[#3A1418]">▶</span>
        Listen: AI narration in Pali
      </Chip>
      <Chip y={far} className="right-[5%] top-[24%] hidden md:flex">
        <span lang="hi">पालि</span> · <span lang="hi">हिन्दी</span> · English
      </Chip>
      <Chip y={far} className="bottom-[18%] left-[7%] flex">
        <span className="h-2 w-2 rounded-full bg-[#9FD39A] shadow-[0_0_8px_#9FD39A]" /> Works offline
      </Chip>
      <Chip y={near} className="bottom-[10%] right-[6%] hidden sm:flex">
        Free · No ads · No sign-up
      </Chip>
    </div>
  );
}
