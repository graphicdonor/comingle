import Image from "next/image";

// A realistic Android phone around a real app screenshot: a satin metal
// frame with side keys, a black bezel, a status bar with a punch-hole camera,
// the gesture bar and a faint glass reflection. Everything is sized in
// container units, so the phone scales with the width it's given.
//
// Screenshots are 393×852 points at 2× (786×1704), taken from the web app
// (see ARCHITECTURE.md, "Landing page" for how to retake them).

export type Screen = "today" | "jataka" | "dhamma" | "timer" | "prayer-hi" | "session";

/** The colour at the top of each screen, so the status bar blends in. */
const TOP: Record<Screen, { bg: string; dark: boolean }> = {
  today: { bg: "#F7F3E9", dark: false },
  jataka: { bg: "#F7F3E9", dark: false },
  dhamma: { bg: "#F7F3E9", dark: false },
  "prayer-hi": { bg: "#F7F3E9", dark: false },
  session: { bg: "#F7F2E8", dark: false },
  timer: { bg: "#3A1418", dark: true },
};

export function Device({
  screen,
  alt,
  className = "",
  priority = false,
  sizes = "(min-width: 768px) 300px, 60vw",
}: {
  screen: Screen;
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
}) {
  const top = TOP[screen];
  const ink = top.dark ? "#F7F2E8" : "#1C1416";
  return (
    <div className={`relative [container-type:inline-size] ${className}`}>
      {/* Side keys: volume and power on the right edge. */}
      <span aria-hidden className="absolute rounded-r-[0.6cqw] bg-[linear-gradient(90deg,#2a2526,#6b6462_55%,#2a2526)]" style={{ right: "-0.9cqw", top: "19%", width: "1.3cqw", height: "11%" }} />
      <span aria-hidden className="absolute rounded-r-[0.6cqw] bg-[linear-gradient(90deg,#2a2526,#6b6462_55%,#2a2526)]" style={{ right: "-0.9cqw", top: "33%", width: "1.3cqw", height: "6%" }} />

      {/* Metal frame */}
      <div
        className="relative"
        style={{
          borderRadius: "15cqw",
          padding: "1.3cqw",
          background: "linear-gradient(150deg, #8d8682 0%, #3b3536 18%, #1d191a 45%, #4a4344 72%, #9a938f 100%)",
          boxShadow:
            "0 3cqw 6cqw -2cqw rgba(20,10,12,0.45), 0 14cqw 28cqw -10cqw rgba(20,10,12,0.55), inset 0 0 0 0.25cqw rgba(255,255,255,0.12)",
        }}
      >
        {/* Bezel */}
        <div style={{ borderRadius: "13.8cqw", padding: "2.3cqw", background: "#060606" }}>
          {/* Screen */}
          <div className="relative overflow-hidden" style={{ borderRadius: "11.6cqw", background: top.bg }}>
            <div aria-hidden className="relative flex items-center justify-between font-semibold" style={{ height: "8.4cqw", padding: "0 7.5cqw", fontSize: "3.5cqw", color: ink }}>
              <span className="tabular-nums">7:20</span>
              {/* Punch-hole camera */}
              <span
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
                style={{ width: "3.6cqw", height: "3.6cqw", background: "radial-gradient(circle at 35% 35%, #2b3140 0%, #07080b 55%)", boxShadow: "0 0 0 0.5cqw #000" }}
              />
              <span className="flex items-center" style={{ gap: "1.4cqw" }}>
                <svg viewBox="0 0 18 12" style={{ width: "4.2cqw" }} fill={ink}>
                  <rect x="0" y="8" width="3" height="4" rx="0.8" />
                  <rect x="5" y="5.5" width="3" height="6.5" rx="0.8" />
                  <rect x="10" y="3" width="3" height="9" rx="0.8" />
                  <rect x="15" y="0" width="3" height="12" rx="0.8" />
                </svg>
                <svg viewBox="0 0 16 12" style={{ width: "4cqw" }} fill={ink}>
                  <path d="M8 12 L0.6 3.6 A11 11 0 0 1 15.4 3.6 Z" />
                </svg>
                <svg viewBox="0 0 26 12" style={{ width: "6.2cqw" }}>
                  <rect x="0.6" y="0.6" width="22" height="10.8" rx="3" fill="none" stroke={ink} strokeOpacity="0.45" strokeWidth="1.2" />
                  <rect x="2.4" y="2.4" width="15.5" height="7.2" rx="1.6" fill={ink} />
                  <rect x="23.6" y="4" width="1.8" height="4" rx="0.9" fill={ink} fillOpacity="0.45" />
                </svg>
              </span>
            </div>
            <Image src={`/landing/screens/${screen}.webp`} alt={alt} width={786} height={1704} sizes={sizes} priority={priority} className="block h-auto w-full" />
            {/* Gesture bar */}
            <span aria-hidden className="absolute left-1/2 -translate-x-1/2 rounded-full" style={{ bottom: "1.6cqw", width: "28cqw", height: "1.1cqw", background: top.dark ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.38)" }} />
            {/* Glass */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{ background: "linear-gradient(118deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.05) 26%, transparent 38%, transparent 100%)" }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
