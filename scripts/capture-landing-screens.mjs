// Retakes the app screenshots shown in the phone mockups on the landing page
// (public/landing/screens/*.webp, used by src/components/landing/device.tsx).
//
//   npm run build && npx next start -p 3124     (in another terminal)
//   node scripts/capture-landing-screens.mjs [http://localhost:3124]
//
// Phone size 393×852 at 3×, saved at 786 px wide. Uses the installed
// Google Chrome.
import { chromium } from "playwright";
import sharp from "sharp";

const BASE = process.argv[2] ?? "http://localhost:3124";
const OUT = "public/landing/screens";

/** name, path, interface language, optional action before the shot */
const SHOTS = [
  ["today", "/app", "en"],
  ["session", "/practice/session/morning", "en"],
  ["dhamma", "/learn/dhammapada/verse/5", "en"],
  ["jataka", "/learn/jataka/sasa-jataka", "en"],
  ["prayer-hi", "/practice/tisarana", "hi"],
  ["timer", "/meditate?practice=metta&minutes=10", "en", async (p) => {
    await p.getByRole("button", { name: /^Begin/ }).last().click();
    await p.waitForTimeout(6000);
  }],
];

const browser = await chromium.launch({ channel: "chrome" });
for (const [name, path, lang, act] of SHOTS) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  await ctx.addInitScript((lang) => {
    localStorage.setItem("practice:ui-lang", JSON.stringify(lang));
    localStorage.setItem("practice:welcomed", "true");
  }, lang);
  const page = await ctx.newPage();
  // Morning, so Today shows the morning practice (not for the running timer).
  if (!act) await page.clock.setFixedTime(new Date("2026-11-30T07:20:00+05:30"));
  await page.goto(BASE + path, { waitUntil: "networkidle" });
  await page.waitForTimeout(1800);
  if (act) await act(page);
  const png = await page.screenshot();
  await sharp(png).resize(786).webp({ quality: 80 }).toFile(`${OUT}/${name}.webp`);
  console.log("saved", name);
  await ctx.close();
}
await browser.close();
