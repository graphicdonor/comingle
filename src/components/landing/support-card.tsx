import Image from "next/image";
import { Coffee, HeartHandshake } from "lucide-react";

// The donation card at the end of the landing page. Gifts go through Buy Me
// a Coffee; WePray itself stays free with or without them.

export const DONATE_URL = "https://buymeacoffee.com/buddhpriyap";

export function SupportCard() {
  return (
    <section id="support" aria-labelledby="support-title" className="scroll-mt-20 bg-[#1E1216] px-4 py-16 sm:px-6 md:py-24">
      <div className="relative mx-auto max-w-4xl overflow-hidden rounded-[2rem] border border-[#E9BE73]/25 bg-[radial-gradient(ellipse_at_top_right,#4A1D24_0%,#2A1419_55%,#1E1216_100%)] px-6 py-10 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)] sm:px-10 md:rounded-[2.5rem] md:px-14 md:py-14">
        {/* A faint, slowly turning Dharma wheel and a warm glow. */}
        <div aria-hidden className="absolute -right-20 -top-20 h-80 w-80 rounded-full bg-[radial-gradient(closest-side,rgba(233,190,115,0.22),transparent)]" />
        <Image
          src="/splash/lotus/wheel.webp"
          alt=""
          width={380}
          height={373}
          className="pointer-events-none absolute -bottom-16 -right-14 w-64 opacity-[0.12] motion-safe:animate-[spin_120s_linear_infinite] md:w-80"
        />

        <div className="relative max-w-2xl">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#E9BE73]">
            <HeartHandshake className="h-4 w-4" strokeWidth={1.8} /> Support WePray
            <span lang="hi" className="normal-case tracking-normal text-[#F7F2E8]/60">
              · सहयोग करें
            </span>
          </p>
          <h2 id="support-title" className="mt-4 text-3xl font-bold leading-tight tracking-tight text-[#F7F2E8] sm:text-4xl">
            Help spread the Buddha&apos;s teaching to everyone
          </h2>

          <figure className="mt-6 border-l-2 border-[#E9BE73]/60 pl-4">
            <blockquote>
              <p lang="pi" className="font-pali text-lg italic text-[#E9BE73]">
                Sabbadānaṃ dhammadānaṃ jināti.
              </p>
              <p className="mt-1 text-[17px] text-[#F7F2E8]">“The gift of the Dhamma surpasses every other gift.”</p>
              <p lang="hi" className="mt-0.5 text-[15px] text-[#F7F2E8]/70">
                सब दानों में धम्म का दान श्रेष्ठ है।
              </p>
            </blockquote>
            <figcaption className="mt-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#F7F2E8]/50">Dhammapada, verse 354</figcaption>
          </figure>

          <p className="mt-6 text-[16px] leading-relaxed text-[#F7F2E8]/85">
            WePray is free for everyone, with no ads and nothing to buy, so that anyone can learn the Dhamma, pray and meditate in their own
            language. Your gift, of any size, helps it reach more people: new prayers, stories and translations, the voices that read them,
            and the servers that keep it all running.
          </p>
          <p lang="hi" className="mt-3 text-[15px] leading-relaxed text-[#F7F2E8]/70">
            आपका छोटा-सा दान भी बुद्ध की शिक्षा को अधिक से अधिक लोगों तक पहुँचाने में सहायता करता है।
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href={DONATE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 rounded-full bg-[#FFDD00] px-6 py-3.5 text-[15px] font-bold text-[#1E1216] shadow-[0_10px_30px_-10px_rgba(255,221,0,0.55)] transition-transform hover:-translate-y-0.5 hover:bg-[#FFE433]"
            >
              <Coffee className="h-5 w-5" strokeWidth={2.2} />
              Support on Buy Me a Coffee
            </a>
          </div>
          <p className="mt-5 text-xs leading-relaxed text-[#F7F2E8]/50">
            Payments are handled by Buy Me a Coffee. WePray stays free whether or not you give.
          </p>
        </div>
      </div>
    </section>
  );
}
