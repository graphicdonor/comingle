import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookHeart,
  BookOpen,
  CloudDownload,
  Flower2,
  GraduationCap,
  Lock,
  Mic,
  BellRing,
  Volume2,
  ShieldCheck,
  Sparkles,
  Sun,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import { StandaloneRedirect } from "@/components/landing/standalone-redirect";
import { LandingHeader } from "@/components/landing/landing-header";
import { Journey, type Chapter } from "@/components/landing/journey/journey";
import { STORIES, storyArt } from "@/lib/learn/jataka";
import { Reveal } from "@/components/landing/motion";
import {
  GooglePlayBadge,
  InstallWebAppButton,
} from "@/components/landing/get-the-app";
import { PrayerDemo, SectionHeading } from "@/components/landing/companion";
import { Device } from "@/components/landing/device";
import { Showcase } from "@/components/landing/showcase";
import { StoryGallery } from "@/components/landing/story-gallery";
import { DONATE_URL, SupportCard } from "@/components/landing/support-card";
import { getVerse, VERSE_COUNT } from "@/lib/learn/dhammapada";
import { OG_IMAGE, ORGANIZATION } from "@/lib/seo";
import {
  PostureFigure,
  type FigureId,
} from "@/components/visuals/posture-figure";
import { SITE_URL } from "@/lib/site-url";
import { PRAYERS } from "@/lib/practice/prayers";
import { MEDITATIONS } from "@/lib/practice/meditations";
import { SESSIONS, sessionMinutes } from "@/lib/practice/sessions";
import { GUIDES } from "@/lib/learn/guides";
import { SubscribeForm } from "@/components/subscribe-form";

const PLAY_URL = "https://play.google.com/store/apps/details?id=in.wepray.app";

export const metadata: Metadata = {
  title: {
    absolute: "WePray: Buddhist Prayers in Pali, Hindi & English, with Audio",
  },
  description:
    "Buddha Vandana, Tisarana, Panchsheel and more Pali prayers with Hindi and English meaning and audio, plus meditation, Jātaka tales and the Dhammapada. Free.",
  keywords: [
    "Buddhist prayers",
    "Buddha Vandana",
    "Namo Tassa Bhagavato Arahato Sammasambuddhassa",
    "Buddham Saranam Gacchami",
    "Tisarana",
    "Three Refuges",
    "Pancasila",
    "Panchsheel",
    "Five Precepts",
    "Metta Sutta",
    "Mangala Sutta",
    "Dhammapada",
    "Dhammapada in Hindi",
    "Dhammapada verses with meaning",
    "Pali chanting",
    "Pali prayers with meaning",
    "Buddhist prayer app",
    "Buddhist meditation",
    "Jataka tales",
    "Jataka stories in Hindi",
    "Vipassana",
    "बुद्ध वंदना",
    "त्रिशरण",
    "पंचशील",
    "बौद्ध प्रार्थना",
    "बुद्धं सरणं गच्छामि",
    "जातक कथाएँ",
    "धम्मपद",
    "बौद्ध ध्यान",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    title: "WePray: Buddhist prayers in Pali, Hindi and English",
    description:
      "Buddha Vandana, Tisarana, Panchsheel, Metta and more, with meaning and audio. Meditation and beginner guides. Free and offline.",
    url: "/",
    siteName: "WePray",
    type: "website",
    locale: "en_IN",
    alternateLocale: ["hi_IN"],
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "WePray: Buddhist prayers in Pali, Hindi and English",
    description:
      "Buddha Vandana, Tisarana, Panchsheel, Metta and more, with meaning and audio. Free and offline.",
    images: [OG_IMAGE.url],
  },
};

const FEATURES: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: BookOpen,
    title: "Pali prayers with meaning",
    text: "Ten traditional recitations, from Buddha Vandanā and the Three Refuges to the Maṅgala Sutta, with Hindi or English meaning beside every line, in Roman script or Devanagari.",
  },
  {
    icon: Volume2,
    title: "Read aloud, line by line",
    text: "Hear every line in Pali and in your language, and follow as it lights up. Slow it down while you learn, speed it up once you know it.",
  },
  {
    icon: Mic,
    title: "Say it right",
    text: "Practise Pali syllable by syllable, with simple tips on long vowels, aspirated consonants and the ṃ. On the web, record yourself and compare.",
  },
  {
    icon: Sun,
    title: "Morning & evening practice",
    text: "A few minutes at sunrise and at dusk: a short sequence of prayers, one at a time, with nothing else on the screen.",
  },
  {
    icon: BookHeart,
    title: "Jātaka tales",
    text: "Stories of the Buddha's past lives, painted and narrated in Hindi and English, each ending with its lesson. Lovely to share with children.",
  },
  {
    icon: Flower2,
    title: "Guided meditation",
    text: "Seven practices, from mindful breathing (ānāpānasati) to loving-kindness and walking meditation, for 3 to 20 minutes, ending with a soft bell.",
  },
  {
    icon: BellRing,
    title: "Gentle reminders",
    text: "A quiet nudge at the time you choose: a notification in the Android app, or a calendar reminder on the web.",
  },
  {
    icon: GraduationCap,
    title: "Guides for beginners",
    text: "How to pray at home, how to sit, from a chair to full lotus, and how to visit a temple, illustrated step by step.",
  },
  {
    icon: Sparkles,
    title: "A verse each day",
    text: "A new verse of the Dhammapada every day, with its meaning in your language and where it comes from.",
  },
];

const POSTURES: { id: FigureId; label: string }[] = [
  { id: "chair", label: "On a chair" },
  { id: "bench", label: "On a bench" },
  { id: "burmese", label: "Cross-legged" },
  { id: "half-lotus", label: "Half-lotus" },
];

const FAQ: { q: string; a: string }[] = [
  {
    q: "What is Buddha Vandana?",
    a: "Buddha Vandanā is the traditional homage that opens most Pali chanting: “Namo tassa bhagavato arahato sammāsambuddhassa”, meaning “Homage to the Blessed One, the Worthy One, the Perfectly Self-Awakened One”. It is recited three times. WePray shows it in Pali with its Hindi and English meaning, and can read it aloud.",
  },
  {
    q: "What does “Buddhaṃ saraṇaṃ gacchāmi” mean?",
    a: "It means “I go to the Buddha for refuge”. It begins the Tisaraṇa, the Three Refuges, in which one takes refuge in the Buddha, the Dhamma (his teaching) and the Saṅgha (the community of practitioners), each recited three times.",
  },
  {
    q: "What are the Five Precepts (Panchsheel)?",
    a: "The Pañcasīla, or Panchsheel, are the five training rules of lay Buddhists: to refrain from harming living beings, from taking what is not given, from sexual misconduct, from false speech, and from intoxicants that cloud the mind. In WePray you can read and recite them in Pali with their meaning.",
  },
  {
    q: "Can I listen to the prayers?",
    a: "Yes. Every prayer can be read aloud line by line, in Pali and in its Hindi or English meaning, at the speed you choose. The voice is AI-generated, to help you follow and learn; it is not a recording of a monk or teacher.",
  },
  {
    q: "How do I pray at home as a Buddhist?",
    a: "Find a quiet place, sit comfortably, take a few calm breaths, then recite Buddha Vandanā, the Three Refuges and the Five Precepts, and close with a wish for the well-being of all beings. WePray’s “How to pray” guide and morning and evening practice walk you through it step by step. Customs differ between communities, and any respectful way is fine.",
  },
  {
    q: "What are Jātaka tales?",
    a: `The Jātakas are stories of the Buddha's earlier lives, 547 of them in the Pali Canon. In each, the Bodhisatta, the one who would become the Buddha, lives as a king, a merchant or an animal and practises a quality like generosity, patience or truthfulness. WePray retells ${STORIES.length} of them simply in Hindi and English, each with a painting, narration and its lesson.`,
  },
  {
    q: "What is the Dhammapada?",
    a: `The Dhammapada is one of the best-loved Buddhist scriptures: ${VERSE_COUNT} short verses of the Buddha's teaching in 26 chapters, from the Khuddaka Nikāya of the Pali Canon. Its fifth verse is famous: “Hatred does not cease by hatred; hatred ceases by love.” WePray has every verse in Pali with Hindi and English translation, a short explanation, and the stories from the commentary that tell why the Buddha spoke them.`,
  },
  {
    q: "How do I start Buddhist meditation as a beginner?",
    a: "Begin with a few minutes of mindful breathing (ānāpānasati): sit comfortably, on a chair if you like, close your eyes and rest your attention on the natural breath, gently returning whenever the mind wanders. WePray guides seven practices, including loving-kindness (mettā) and walking meditation, from 3 to 20 minutes, with a soft bell to begin and end and quiet sounds that keep time while your eyes are closed.",
  },
  {
    q: "Is there an Android app?",
    a: "Yes. WePray is free on Google Play, with offline listening, controls on the lock screen and daily reminder notifications. On any other phone or computer, use it in your browser or install it as a web app.",
  },
  {
    q: "Is WePray free?",
    a: "Yes. WePray is free, with no ads, no subscriptions and nothing to unlock.",
  },
  {
    q: "Do I need to create an account?",
    a: "No. You can use every prayer, guide and meditation without signing up, and your saved prayers and settings stay on your own device. If you like, sign in with Google to sync them privately across your devices.",
  },
  {
    q: "Can I use it without internet?",
    a: "Yes. Open Settings and choose “Download for offline” once; after that, prayers, guides, meditation and illustrations all work with no connection.",
  },
  {
    q: "Which Buddhist tradition is it based on?",
    a: "The prayers are traditional Pali recitations widely used in Theravāda and by Buddhist communities across India. Practices differ between traditions and communities, and the app says so wherever it matters. Every prayer shows its source.",
  },
  {
    q: "Are the translations reviewed?",
    a: "Each prayer and guide shows its review status. Hindi and English translations are clearly marked as drafts until a qualified reviewer has checked them.",
  },
  {
    q: "Does it work in Hindi?",
    a: "Yes. The whole app is available in Hindi and English, and you can read Pali in Roman script or Devanagari.",
  },
  {
    q: "Is it a substitute for a teacher or medical advice?",
    a: "No. WePray supports your own practice and learning; it doesn't replace a teacher, monastery or community, and meditation here is a contemplative practice, not a medical or therapeutic treatment.",
  },
];

/** The verse quoted in the Stories section: hatred ceases by love. */
const DHP_QUOTE = getVerse(5);

function Cta({ tone = "dark" }: { tone?: "dark" | "light" }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Link
        href="/app"
        className={`inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-[15px] font-bold transition-colors ${
          tone === "dark"
            ? "bg-[#6D252C] text-[#F7F2E8] hover:bg-[#5E1F25]"
            : "bg-[#F7F2E8] text-[#6D252C] hover:bg-white"
        }`}
      >
        Open WePray <ArrowRight className="h-4 w-4" />
      </Link>
      <GooglePlayBadge tone={tone === "dark" ? "dark" : "light"} />
      <InstallWebAppButton tone={tone === "dark" ? "dark" : "light"} />
    </div>
  );
}

function ChapterLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#F7F2E8]/35 bg-black/15 px-5 py-2.5 text-sm font-bold text-[#F7F2E8] backdrop-blur-sm transition-colors hover:border-[#E9BE73] hover:text-[#E9BE73]"
    >
      {children} <ArrowRight className="h-4 w-4" />
    </Link>
  );
}

const lead = "mt-5 text-[17px] leading-relaxed text-[#F7F2E8]/85 sm:text-lg";
const hindi = "mt-2 text-base text-[#F7F2E8]/70";
const headline =
  "text-[40px] font-bold leading-[1.04] tracking-[-0.025em] sm:text-[56px] lg:text-[64px]";

/** The opening journey: one day of practice, from before dawn to night. */
function chapters(): Chapter[] {
  const stories = STORIES.slice(0, 3);
  const minutes = (id: string) =>
    sessionMinutes(SESSIONS.find((x) => x.id === id)!);
  const morningMinutes = minutes("morning");
  const eveningMinutes = minutes("evening");
  return [
    {
      id: "dawn",
      label: "Before dawn",
      labelHi: "ब्रह्म मुहूर्त",
      content: (
        <>
          <h1>
            <span className={`block ${headline}`}>
              Begin in <span className="text-[#E9BE73]">stillness.</span>
            </span>
            <span className="mt-4 block text-lg font-semibold sm:text-xl">
              Buddhist prayers in Pali, with Hindi and English meaning
            </span>
          </h1>
          <p className={lead}>
            Recite Buddha Vandanā, the Three Refuges and the Five Precepts with
            their meaning beside every line. Listen along, sit in meditation and
            learn at your own pace.
          </p>
          <p lang="hi" className={hindi}>
            बुद्ध वंदना, त्रिशरण और पंचशील: पालि पाठ, हिन्दी अर्थ और ऑडियो के साथ।
          </p>
          <div className="mt-7">
            <Cta tone="light" />
          </div>
          <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-[#F7F2E8]/75">
            {["Free", "No ads", "No sign-up", "Works offline"].map((t) => (
              <li key={t} className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden
                  className="h-1.5 w-1.5 rounded-full bg-[#E9BE73]"
                />{" "}
                {t}
              </li>
            ))}
          </ul>
        </>
      ),
    },
    {
      id: "sunrise",
      label: "Sunrise",
      labelHi: "प्रातः",
      content: (
        <>
          <h2 className={headline}>
            Take refuge as the{" "}
            <span className="text-[#E9BE73]">sun rises.</span>
          </h2>
          <p className={lead}>
            A {morningMinutes}-minute morning practice, one prayer at a time.
            Press play and follow each line as it&apos;s read aloud, then learn
            to say it yourself.
          </p>
          <p lang="hi" className={hindi}>
            हर सुबह, कुछ मिनट की वंदना से दिन की शुरुआत।
          </p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {PRAYERS.slice(0, 4).map((pr) => (
              <li key={pr.slug}>
                <Link
                  href={`/practice/${pr.slug}`}
                  className="inline-flex rounded-full bg-[#F7F2E8]/12 px-3.5 py-1.5 font-pali text-[15px] italic text-[#F7F2E8] ring-1 ring-[#F7F2E8]/20 hover:bg-[#F7F2E8]/20"
                >
                  {pr.title.pi}
                </Link>
              </li>
            ))}
          </ul>
          <ChapterLink href="/practice">
            Explore all {PRAYERS.length} prayers
          </ChapterLink>
        </>
      ),
    },
    {
      id: "midday",
      label: "Midday",
      labelHi: "मध्याह्न",
      content: (
        <>
          <h2 className={headline}>
            Stories older than <span className="text-[#E9BE73]">the tree.</span>
          </h2>
          <p className={lead}>
            {`The hare who gave himself, the deer king who saved a mother, the monkey who became a bridge. ${STORIES.length} Jātaka tales of the Buddha's past lives, painted, narrated and told simply, each with its lesson.`}
          </p>
          <p lang="hi" className={hindi}>
            जातक कथाएँ, चित्रों और आवाज़ के साथ, हिन्दी में।
          </p>
          <ul className="mt-6 flex gap-3">
            {stories.map((st) => {
              const art = storyArt(st.slug);
              return (
                <li key={st.slug} className="w-28 sm:w-32">
                  <Link
                    href={`/learn/jataka/${st.slug}`}
                    className="group block"
                  >
                    {art && (
                      <Image
                        src={art}
                        alt=""
                        width={128}
                        height={128}
                        className="aspect-square w-full rounded-2xl object-cover ring-1 ring-[#F7F2E8]/25 transition-transform group-hover:-translate-y-1"
                      />
                    )}
                    <span className="mt-2 block text-[13px] font-semibold leading-snug text-[#F7F2E8]/90">
                      {st.title.en}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <ChapterLink href="/learn/jataka">Read the Jātaka tales</ChapterLink>
        </>
      ),
    },
    {
      id: "dusk",
      label: "Dusk",
      labelHi: "संध्या",
      content: (
        <>
          <h2 className={headline}>
            Light a lamp. <span className="text-[#E9BE73]">Sit a while.</span>
          </h2>
          <p className={lead}>
            Close the day with a {eveningMinutes}-minute evening practice, or
            sit with one of {MEDITATIONS.length} guided meditations, 3 to 20
            minutes, ending with a soft bell.
          </p>
          <p lang="hi" className={hindi}>
            संध्या वंदना और ध्यान, कोमल घंटी के साथ।
          </p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {MEDITATIONS.slice(0, 4).map((m) => (
              <li
                key={m.id}
                className="rounded-full bg-[#F7F2E8]/12 px-3.5 py-1.5 text-sm text-[#F7F2E8] ring-1 ring-[#F7F2E8]/20"
              >
                {m.title.en}
              </li>
            ))}
          </ul>
          <ChapterLink href="/meditate">Start a meditation</ChapterLink>
        </>
      ),
    },
    {
      id: "night",
      label: "Night",
      labelHi: "रात्रि",
      content: (
        <>
          <h2 className={headline}>
            Carry the quiet <span className="text-[#E9BE73]">with you.</span>
          </h2>
          <p className={lead}>
            Download once and pray anywhere, even without internet. No ads, no
            streaks, no sign-up: your practice stays on your phone. Free on
            Android and the web.
          </p>
          <p lang="hi" className={hindi}>
            आज ही अभ्यास शुरू करें। निःशुल्क, बिना विज्ञापन।
          </p>
          <div className="mt-7">
            <Cta tone="light" />
          </div>
        </>
      ),
    },
  ];
}

export default function LandingPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: "WePray",
        publisher: { "@id": ORGANIZATION["@id"] },
        url: SITE_URL,
        inLanguage: ["en", "hi"],
        description:
          "Buddhist prayers in Pali with Hindi and English meaning and audio, meditation, Jātaka tales and beginner guides.",
      },
      ORGANIZATION,
      {
        "@type": "MobileApplication",
        "@id": `${SITE_URL}/#app`,
        image: `${SITE_URL}${OG_IMAGE.url}`,
        screenshot: ["today", "session", "dhamma", "jataka", "timer"].map((s) => `${SITE_URL}/landing/screens/${s}.webp`),
        publisher: { "@id": ORGANIZATION["@id"] },
        name: "WePray",
        applicationCategory: "LifestyleApplication",
        operatingSystem: "Android, Web",
        inLanguage: ["en", "hi"],
        description:
          "Buddhist prayers in Pali with Hindi and English meaning and audio, morning and evening practice, guided meditation, pronunciation practice, Jātaka tales and beginner guides.",
        url: SITE_URL,
        installUrl: PLAY_URL,
        sameAs: [PLAY_URL],
        offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
        featureList: FEATURES.map((f) => f.title),
      },
      {
        "@type": "ItemList",
        name: "Buddhist prayers in Pali with Hindi and English meaning",
        itemListElement: PRAYERS.map((p, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: `${p.title.pi} (${p.title.en})`,
          url: `${SITE_URL}/practice/${p.slug}`,
        })),
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQ.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#F7F2E8] text-[#2A1A1C]">
      <StandaloneRedirect />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <LandingHeader />

      <main>
        <Journey chapters={chapters()} />
        {/* The rest of the page slides up over the scene, like a sheet. */}
        <div
          id="page"
          className="relative z-10 -mt-[100svh] overflow-hidden rounded-t-[28px] bg-[#F7F2E8] shadow-[0_-20px_50px_-20px_rgba(10,12,30,0.6)] md:rounded-t-[44px]"
        >
          {/* What's inside */}
          <section
            id="inside"
            aria-labelledby="inside-title"
            className="scroll-mt-20 py-20 md:py-28 bg-[#FFFCF6] border-y border-[#E7DCC8]/70"
          >
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <Reveal>
                <SectionHeading
                  id="inside-title"
                  eyebrow="What's inside"
                  title="Everything for a daily practice, nothing in the way"
                  intro="Prayer, meditation and learning in one quiet place, in Hindi and English. No ads, no streaks, no noise."
                  center
                />
              </Reveal>
              <Reveal className="mt-12 md:mt-16">
                <Showcase />
              </Reveal>
              <div className="mt-14 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {FEATURES.map((f, i) => (
                  <Reveal key={f.title} delay={(i % 3) * 0.08}>
                    <div className="h-full rounded-3xl bg-white border border-[#E7DCC8] p-6">
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F7F2E8] text-[#6D252C]">
                        <f.icon className="h-5 w-5" strokeWidth={1.8} />
                      </span>
                      <h3 className="mt-4 text-lg font-bold">{f.title}</h3>
                      <p className="mt-2 text-[15px] leading-relaxed text-[#5B5350]">
                        {f.text}
                      </p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>

          {/* Try a prayer */}
          <section
            id="prayers"
            aria-labelledby="prayers-title"
            className="scroll-mt-20 py-20 md:py-28"
          >
            <div className="mx-auto max-w-6xl px-4 sm:px-6 grid md:grid-cols-2 gap-12 items-center">
              <Reveal>
                <SectionHeading
                  id="prayers-title"
                  eyebrow="Try it here"
                  title="Pali, with its meaning beside every line"
                  intro="Read the Pali alone, with its meaning, or the meaning by itself, in Hindi or English, in Roman script or Devanagari. Try it below on the Three Refuges."
                />
                <ul className="mt-6 space-y-2 text-[15px] text-[#5B5350]">
                  {[
                    "Source and tradition shown for every prayer",
                    "Adjustable text size, save and share",
                    "Morning and evening sessions built from these prayers",
                  ].map((t) => (
                    <li key={t} className="flex gap-2.5">
                      <span
                        aria-hidden
                        className="mt-2 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-[#87977A]"
                      />{" "}
                      {t}
                    </li>
                  ))}
                </ul>
              </Reveal>
              <Reveal delay={0.1}>
                <PrayerDemo />
              </Reveal>
            </div>
          </section>

          {/* Prayer library */}
          <section
            id="library"
            aria-labelledby="library-title"
            className="scroll-mt-20 pb-20 md:pb-28"
          >
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <Reveal>
                <SectionHeading
                  id="library-title"
                  eyebrow="Prayer library"
                  title="Buddhist prayers in Pali, with Hindi and English meaning"
                  intro={`${PRAYERS.length} traditional Pali recitations, from Buddha Vandanā and the Three Refuges to the Maṅgala Sutta. Each one shows where it comes from, can be read aloud and comes with pronunciation help.`}
                />
                <p
                  lang="hi"
                  className="mt-3 max-w-2xl text-base leading-relaxed text-[#6E6560]"
                >
                  बुद्ध वंदना, त्रिशरण, पंचशील, मैत्री भावना और महामंगल सुत्त: पालि पाठ,
                  हिन्दी अर्थ और ऑडियो के साथ।
                </p>
              </Reveal>
              <ul className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {PRAYERS.map((p) => (
                  <li key={p.slug}>
                    <Link
                      href={`/practice/${p.slug}`}
                      className="group flex h-full flex-col rounded-3xl bg-white border border-[#E7DCC8] p-5 hover:border-[#6D252C]/40 transition-colors"
                    >
                      <h3 className="text-lg font-bold text-[#2A1A1C] group-hover:text-[#6D252C]">
                        {p.title.pi}{" "}
                        <span className="font-normal text-[#6E6560]">
                          · {p.title.en}
                        </span>
                      </h3>
                      <p lang="hi" className="text-sm text-[#885F19]">
                        {p.title.hi}
                      </p>
                      {p.sections[0]?.lines[0] && (
                        <p
                          lang="pi"
                          className="mt-3 text-[15px] italic text-[#5B5350]"
                        >
                          “{p.sections[0].lines[0].pi.replace(/[,;:.]+$/, "")}”
                        </p>
                      )}
                      <p className="mt-2 text-sm leading-relaxed text-[#5B5350]">
                        {p.summary.en}
                      </p>
                      <span className="mt-auto pt-3 inline-flex items-center gap-1 text-sm font-bold text-[#6D252C]">
                        Read with meaning <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>

              <div className="relative mt-16 overflow-hidden rounded-[2rem] bg-[#2A1219] text-[#F7F2E8] md:rounded-[2.5rem]">
                <Image
                  src="/landing/day/chapter-1.webp"
                  alt=""
                  fill
                  sizes="(min-width: 1152px) 1152px, 100vw"
                  className="object-cover opacity-60"
                />
                <div
                  aria-hidden
                  className="absolute inset-0 bg-[linear-gradient(100deg,rgba(42,18,25,0.96)_0%,rgba(42,18,25,0.86)_45%,rgba(42,18,25,0.35)_100%)]"
                />
                <div className="relative grid items-start gap-8 p-6 pb-0 sm:p-8 sm:pb-0 md:grid-cols-[1fr_300px] md:gap-12 md:p-12 md:pb-0">
                  <div className="md:pb-12">
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#E9BE73]">
                      Meditate
                    </p>
                    <h3 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                      Buddhist meditation for beginners
                    </h3>
                    <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-[#F7F2E8]/80">
                      Short, guided practices with written steps in Hindi and
                      English, from 3 to 20 minutes. Close your eyes: a soft
                      bell begins and ends the sit, a quiet breath sound keeps
                      the rhythm and a light chime marks each minute.
                    </p>
                    <ul className="mt-6 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                      {MEDITATIONS.map((m) => (
                        <li key={m.id} className="text-[15px]">
                          <span className="font-semibold">{m.title.en}</span>
                          {m.pali && (
                            <span className="text-[#E9BE73]/90"> · {m.pali}</span>
                          )}
                          <span className="block text-sm text-[#F7F2E8]/65">
                            {m.summary.en}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <Link
                      href="/meditate"
                      className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#F7F2E8] px-5 py-3 text-sm font-bold text-[#6D252C] hover:bg-white"
                    >
                      Start a meditation <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                  <Reveal className="mx-auto -mb-28 w-[230px] sm:w-[260px] md:mt-2 md:w-[290px]">
                    <Device
                      screen="timer"
                      alt="The meditation timer counting down a loving-kindness sit"
                      sizes="290px"
                    />
                  </Reveal>
                </div>
              </div>
            </div>
          </section>

          {/* Stories */}
          <section
            id="stories"
            aria-labelledby="stories-title"
            className="relative scroll-mt-20 overflow-hidden bg-[#0E1426] py-20 md:py-28"
          >
            <Image
              src="/landing/day/chapter-5.webp"
              alt=""
              fill
              sizes="100vw"
              className="object-cover object-top opacity-50"
            />
            <div
              aria-hidden
              className="absolute inset-0 bg-[linear-gradient(180deg,rgba(14,20,38,0.55)_0%,rgba(14,20,38,0.88)_45%,#0E1426_75%)]"
            />
            <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 md:grid-cols-[1fr_300px]">
              <Reveal>
                <SectionHeading
                  id="stories-title"
                  eyebrow="Stories & the Dhammapada"
                  title="Wisdom told as stories"
                  intro={`${STORIES.length} Jātaka tales of the Buddha's past lives, each painted, narrated and told simply with its lesson. And all ${VERSE_COUNT} verses of the Dhammapada in Pali, with English, Hindi and a short explanation.`}
                  light
                />
                {DHP_QUOTE && (
                  <figure className="mt-8 max-w-xl rounded-3xl border border-white/10 bg-white/[0.06] p-6 backdrop-blur-sm">
                    <p lang="pi" className="font-pali text-lg italic leading-relaxed text-[#E9BE73]">
                      {DHP_QUOTE.pi.join(" ")}
                    </p>
                    <blockquote className="mt-3 text-[17px] leading-relaxed text-[#F7F2E8]">
                      “{DHP_QUOTE.en}”
                    </blockquote>
                    {DHP_QUOTE.hi && (
                      <p lang="hi" className="mt-2 text-[15px] leading-relaxed text-[#F7F2E8]/70">
                        {DHP_QUOTE.hi}
                      </p>
                    )}
                    <figcaption className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-[#F7F2E8]/55">
                      Dhammapada, verse {DHP_QUOTE.n}
                    </figcaption>
                  </figure>
                )}
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link
                    href="/learn/jataka"
                    className="inline-flex items-center gap-2 rounded-full bg-[#F7F2E8] px-5 py-3 text-sm font-bold text-[#6D252C] hover:bg-white"
                  >
                    Read the Jātaka tales <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/learn/dhammapada"
                    className="inline-flex items-center gap-2 rounded-full border border-[#F7F2E8]/30 px-5 py-3 text-sm font-bold text-[#F7F2E8] hover:border-[#F7F2E8]"
                  >
                    Open the Dhammapada <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </Reveal>
              <Reveal delay={0.1} className="mx-auto w-[240px] rotate-[4deg] sm:w-[270px] md:w-[300px]">
                <Device
                  screen="jataka"
                  alt="The Hare in the Moon, a Jātaka tale with its painting and narration"
                  sizes="300px"
                />
              </Reveal>
            </div>
            <div className="relative mt-16 md:mt-20">
              <StoryGallery />
            </div>
          </section>

          {/* Learn */}
          <section
            id="learn"
            aria-labelledby="learn-title"
            className="scroll-mt-20 py-20 md:py-28 bg-[#FFFCF6] border-y border-[#E7DCC8]/70"
          >
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <Reveal>
                <SectionHeading
                  id="learn-title"
                  eyebrow="New to practice?"
                  title="Learn how to pray and how to sit"
                  intro="Never prayed before? Start here. Short, illustrated guides on how to pray at home, how to sit comfortably, from a chair to the lotus, and how to visit a temple respectfully."
                  center
                />
              </Reveal>
              <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-4">
                {POSTURES.map((p, i) => (
                  <Reveal key={p.id} delay={i * 0.07}>
                    <figure className="rounded-3xl bg-[#F3ECDF] p-4 pb-3">
                      <PostureFigure
                        id={p.id}
                        decorative
                        still
                        className="mx-auto h-40 sm:h-48"
                      />
                      <figcaption className="mt-2 text-center text-sm font-semibold text-[#2A1A1C]">
                        {p.label}
                      </figcaption>
                    </figure>
                  </Reveal>
                ))}
              </div>
              <p className="mt-6 text-center text-sm text-[#6E6560]">
                Any safe, comfortable posture is fine. No posture is required.
              </p>
              <div className="mt-8 flex justify-center">
                <Link
                  href="/learn"
                  className="inline-flex items-center gap-2 rounded-full border border-[#6D252C]/25 bg-white px-5 py-3 text-sm font-bold text-[#6D252C] hover:border-[#6D252C]"
                >
                  Read the guides <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </section>

          {/* Private & offline */}
          <section
            id="private"
            aria-labelledby="private-title"
            className="relative scroll-mt-20 overflow-hidden bg-[#3A1418] py-20 md:py-28"
          >
            <div
              aria-hidden
              className="absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full bg-[radial-gradient(closest-side,rgba(233,190,115,0.22),transparent)]"
            />
            <Image
              src="/splash/lotus/wheel.webp"
              alt=""
              width={380}
              height={373}
              className="pointer-events-none absolute -bottom-24 -left-20 w-[340px] opacity-[0.07] motion-safe:animate-[spin_120s_linear_infinite]"
            />
            <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
              <Reveal>
                <SectionHeading
                  id="private-title"
                  eyebrow="Private & offline"
                  title="Your practice stays yours"
                  intro="Prayer and meditation are personal. WePray is built so that what you do in it stays with you."
                  light
                />
              </Reveal>
              <div className="mt-12 grid sm:grid-cols-3 gap-5">
                {[
                  {
                    icon: Lock,
                    title: "No account needed",
                    text: "Use everything without signing up. Your saved prayers and settings stay on your device; sign in with Google only if you want them on all your devices.",
                  },
                  {
                    icon: CloudDownload,
                    title: "Works without internet",
                    text: "Download once from Settings, then pray anywhere: on a train, in the hills, in a temple with no signal.",
                  },
                  {
                    icon: ShieldCheck,
                    title: "Calm by design",
                    text: "No ads, no streaks, no pressure to come back. Gentle motion that switches off if you prefer less, and support for zoom and screen readers.",
                  },
                ].map((c, i) => (
                  <Reveal key={c.title} delay={i * 0.08}>
                    <div className="h-full rounded-3xl bg-white/[0.06] border border-white/10 p-6">
                      <c.icon
                        className="h-6 w-6 text-[#E9BE73]"
                        strokeWidth={1.8}
                      />
                      <h3 className="mt-4 text-lg font-bold text-[#F7F2E8]">
                        {c.title}
                      </h3>
                      <p className="mt-2 text-[15px] leading-relaxed text-[#F7F2E8]/75">
                        {c.text}
                      </p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>

          {/* Made with respect */}
          <section aria-labelledby="respect-title" className="py-20 md:py-28">
            <div className="mx-auto max-w-3xl px-4 sm:px-6 text-center">
              <Reveal>
                <Image
                  src="/splash/lotus/wheel.webp"
                  alt=""
                  width={152}
                  height={149}
                  className="mx-auto w-16 drop-shadow-[0_6px_18px_rgba(185,130,40,0.35)] motion-safe:animate-[spin_60s_linear_infinite]"
                />
                <h2
                  id="respect-title"
                  className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight"
                >
                  Made with respect
                </h2>
                <p className="mt-5 text-lg leading-relaxed text-[#5B5350]">
                  Buddhist practice differs between traditions, countries and
                  communities, and WePray doesn&apos;t present any one way as
                  the only way. Every prayer shows its source, translations show
                  their review status, and customs are described as customs, not
                  rules.
                </p>
                <p className="mt-4 text-[15px] leading-relaxed text-[#6E6560]">
                  WePray supports your practice; it doesn&apos;t replace a
                  teacher, monastery or community.
                </p>
              </Reveal>
            </div>
          </section>

          {/* FAQ */}
          <section
            id="faq"
            aria-labelledby="faq-title"
            className="scroll-mt-20 pb-20 md:pb-28"
          >
            <div className="mx-auto max-w-3xl px-4 sm:px-6">
              <h2
                id="faq-title"
                className="text-center text-3xl font-bold tracking-tight"
              >
                Questions about Buddhist prayer and WePray
              </h2>
              <div className="mt-8 divide-y divide-[#E7DCC8] rounded-3xl border border-[#E7DCC8] bg-white">
                {FAQ.map((f) => (
                  <details key={f.q} className="group px-6 py-5">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-semibold [&::-webkit-details-marker]:hidden">
                      {f.q}
                      <span
                        aria-hidden
                        className="text-2xl leading-none text-[#885F19] transition-transform group-open:rotate-45"
                      >
                        +
                      </span>
                    </summary>
                    <p className="mt-3 text-[15px] leading-relaxed text-[#5B5350]">
                      {f.a}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          </section>

          {/* Final call to action */}
          <section className="relative overflow-hidden bg-[#6D252C]">
            <Image
              src="/landing/day/chapter-2.webp"
              alt=""
              fill
              sizes="100vw"
              className="object-cover object-[60%_50%]"
            />
            <div
              aria-hidden
              className="absolute inset-0 bg-[linear-gradient(90deg,rgba(80,24,32,0.97)_0%,rgba(80,24,32,0.9)_50%,rgba(80,24,32,0.45)_100%)]"
            />
            <div className="relative mx-auto max-w-6xl px-4 sm:px-6 pt-16 md:pt-20 grid md:grid-cols-[1fr_auto] gap-10 items-start">
              <div>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#F7F2E8]">
                  Begin your practice today
                </h2>
                <p className="mt-3 text-lg text-[#F7F2E8]/80">
                  A few minutes a day is enough to begin. Free, private, in
                  Hindi and English. <span lang="hi">आज ही अभ्यास शुरू करें।</span>
                </p>
                <div className="mt-7">
                  <Cta tone="light" />
                </div>
                <div className="mt-10 mb-16 md:mb-20 max-w-lg border-t border-[#F7F2E8]/15 pt-6">
                  <p className="font-bold text-[#F7F2E8]">Get updates by email</p>
                  <p className="mt-1 mb-3 text-sm text-[#F7F2E8]/75">
                    Now and then: new prayers, stories and app updates. No spam.
                  </p>
                  <SubscribeForm source="landing" dark />
                </div>
              </div>
              <Reveal className="hidden md:block w-[270px] -mb-24 rotate-[-5deg]">
                <Device
                  screen="prayer-hi"
                  alt="Tisaraṇa, the Three Refuges, with the app fully in Hindi"
                  sizes="270px"
                />
              </Reveal>
            </div>
          </section>

          {/* Donations */}
          <SupportCard />
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-[#2A1A1C] text-[#F7F2E8]/70">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 flex flex-col sm:flex-row gap-6 sm:items-center sm:justify-between text-sm">
          <div>
            <p className="text-lg font-bold text-[#F7F2E8]">WePray</p>
            <p className="mt-1">
              Learn the Dhamma. Practise with mindfulness. Live with compassion.
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/practice" className="hover:text-[#F7F2E8]">
              Prayers
            </Link>
            <Link href="/meditate" className="hover:text-[#F7F2E8]">
              Meditation
            </Link>
            {GUIDES.map((g) => (
              <Link
                key={g.slug}
                href={`/learn/${g.slug}`}
                className="hover:text-[#F7F2E8]"
              >
                {g.title.en}
              </Link>
            ))}
            <a href={DONATE_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#E9BE73] hover:text-[#F7F2E8]">
              Support WePray
            </a>
            <Link href="/privacy" className="hover:text-[#F7F2E8]">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-[#F7F2E8]">
              Terms
            </Link>
            <Link href="/contact" className="hover:text-[#F7F2E8]">
              Contact
            </Link>
            <Link href="/delete-account" className="hover:text-[#F7F2E8]">
              Delete account
            </Link>
          </nav>
        </div>
        <p className="border-t border-white/10 py-4 text-center text-xs text-[#F7F2E8]/50">
          © {new Date().getFullYear()} WePray
        </p>
      </footer>
    </div>
  );
}
