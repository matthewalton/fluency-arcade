import type { Metadata, Viewport } from "next";
import { Pixelify_Sans } from "next/font/google";
import { getMessages } from "next-intl/server";

import { QueryProvider } from "@/components/QueryProvider";
import { GAME_NAME } from "@/config/game";
import { siteCopy, siteUrl } from "@/config/site";
import { fill } from "@/fonts/fill";
import { DEFAULT_INTERFACE_LANG } from "@/i18n/interfaceLang";
import { ShellInterfaceText } from "@/i18n/ShellInterfaceText";
import { SHARE_CARD } from "@/lib/seo";

import "./globals.css";

const pixel = Pixelify_Sans({
  variable: "--font-pixel",
  subsets: ["latin"],
});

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

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Named, so no cookie is read: the shell is static (ADR 0011).
  const messages = await getMessages({ locale: DEFAULT_INTERFACE_LANG });

  return (
    <html
      lang={DEFAULT_INTERFACE_LANG}
      className={`${pixel.variable} ${fill.variable}`}
    >
      <body>
        <ShellInterfaceText messages={messages}>
          <QueryProvider>{children}</QueryProvider>
        </ShellInterfaceText>
      </body>
    </html>
  );
}
