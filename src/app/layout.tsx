import type { Metadata, Viewport } from "next";
import { Pixelify_Sans } from "next/font/google";
import { DEFAULT_PACK_ID, GAME_NAME, PACK_PENDING_ATTR, PACK_STORAGE_KEY } from "@/config/game";
import { siteCopy, siteUrl } from "@/config/site";
import { SHARE_CARD } from "@/lib/seo";
import { UI_LANG } from "@/i18n/strings";
import "./globals.css";

const pixel = Pixelify_Sans({
  variable: "--font-pixel",
  subsets: ["latin"],
});

const copy = siteCopy();

/**
 * The defaults every page builds on. Canonical and `og:url` are set per
 * indexed page (`indexedMetadata`), so a noindex page never points at another.
 */
export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: { default: copy.homeTitle, template: `%s · ${GAME_NAME}` },
  description: copy.descriptions["/"],
  openGraph: { type: "website", siteName: GAME_NAME, title: copy.homeTitle, description: copy.descriptions["/"] },
  twitter: {
    card: "summary_large_image",
    title: copy.homeTitle,
    description: copy.descriptions["/"],
    images: [{ ...SHARE_CARD, alt: copy.cardAlt }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Android Chrome shrinks the page for the keyboard; iOS ignores this (see useViewportHeight).
  interactiveWidget: "resizes-content",
  themeColor: "#2A2440",
};

/** Runs before the first paint: hides the page while a non-default pack is stored (see PACK_PENDING_ATTR). */
const packPendingScript = `(function(){try{var p=localStorage.getItem(${JSON.stringify(PACK_STORAGE_KEY)});if(p&&p!==${JSON.stringify(DEFAULT_PACK_ID)})document.documentElement.setAttribute(${JSON.stringify(PACK_PENDING_ATTR)},"")}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang={UI_LANG} className={pixel.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: packPendingScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
