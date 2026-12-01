import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ServiceWorkerRegister } from "@/components/pwa/sw-register";
import { InstallPrompt } from "@/components/pwa/install-prompt";
import { SplashScreen } from "@/components/splash/splash-screen";
import { LOTUS_ART, lotusSrc } from "@/lib/splash";
import { preload } from "react-dom";
import { SITE_URL } from "@/lib/site-url";
import { OG_IMAGE } from "@/lib/seo";
import { DialogProvider } from "@/components/ui/dialog";
import "@/lib/fonts.css";


export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "WePray — Buddhist Prayers, Meditation & Dhammapada in Hindi and English",
  description: "Buddhist prayers in Pali with Hindi and English meaning and audio, guided meditation, Jātaka tales and the Dhammapada. Free, no ads, works offline.",
  applicationName: "WePray",
  keywords: ["Buddhist prayers", "Pali", "Buddha Vandana", "Tisarana", "Pancasila", "Dhammapada", "Jataka tales", "meditation", "Dhamma", "बुद्ध वंदना", "धम्मपद"],
  authors: [{ name: "WePray" }],
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "WePray",
  },
  formatDetection: { telephone: false },
  // No url here: each page sets its own (lib/seo.ts), so shares never all
  // point at the home page.
  openGraph: {
    type: "website",
    siteName: "WePray",
    locale: "en_IN",
    title: "WePray — Buddhist prayers, meditation and the Dhammapada",
    description: "Learn the Dhamma. Practise with mindfulness. Live with compassion.",
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "WePray — Buddhist prayers, meditation and the Dhammapada",
    description: "Learn the Dhamma. Practise with mindfulness. Live with compassion.",
    images: [OG_IMAGE.url],
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    shortcut: "/icons/icon-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#F7F2E8",
  width: "device-width",
  initialScale: 1,
  // Pinch-zoom stays enabled: readers with low vision need it (WCAG 1.4.4).
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Start fetching the splash artwork with the HTML, before any JavaScript.
  for (const name of LOTUS_ART) preload(lotusSrc(name), { as: "image", type: "image/webp", fetchPriority: "high" });
  return (
    <html lang="en">
      <body>
        <DialogProvider>{children}</DialogProvider>
        <SplashScreen />
        <ServiceWorkerRegister />
        <InstallPrompt />
      </body>
    </html>
  );
}
