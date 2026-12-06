import { GAME_NAME } from "@fluency-arcade/core/config/game";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";

import { QueryProvider } from "@/components/QueryProvider";
import { siteCopy, siteUrl } from "@/config/site";
import { fill } from "@/fonts/fill";
import { pixel } from "@/fonts/pixel";
import { words } from "@/fonts/words";
import { DEFAULT_INTERFACE_LANG } from "@/i18n/interfaceLang";
import { SHARE_CARD } from "@/lib/seo";

import "./globals.css";

/**
 * The defaults every page builds on. Canonical and `og:url` are set per
 * indexed page (`indexedMetadata`), so a noindex page never points at another.
 */
export async function generateMetadata(): Promise<Metadata> {
  const copy = await siteCopy();

  return {
    metadataBase: siteUrl(),
    title: { default: copy.homeTitle, template: `%s · ${GAME_NAME}` },
    description: copy.descriptions["/"],
    openGraph: {
      type: "website",
      siteName: GAME_NAME,
      title: copy.homeTitle,
      description: copy.descriptions["/"],
    },
    twitter: {
      card: "summary_large_image",
      title: copy.homeTitle,
      description: copy.descriptions["/"],
      images: [{ ...SHARE_CARD, alt: copy.cardAlt }],
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Android Chrome shrinks the page for the keyboard; iOS ignores this (see useViewportHeight).
  interactiveWidget: "resizes-content",
  themeColor: "#2A2440",
};

/** next-intl's provider takes the locale, messages and time zone from the request config (`src/i18n/request.ts`). */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang={DEFAULT_INTERFACE_LANG}
      className={`${pixel.variable} ${fill.variable} ${words.variable}`}
    >
      <body>
        <NextIntlClientProvider>
          <QueryProvider>{children}</QueryProvider>
        </NextIntlClientProvider>
        {/* Real players' web vitals and page views, cookieless (ADR 0020). */}
        <SpeedInsights />
        <Analytics />
      </body>
    </html>
  );
}
