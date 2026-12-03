import type { Metadata, Viewport } from "next";
import { Pixelify_Sans } from "next/font/google";

import {
  DEFAULT_PACK_ID,
  GAME_NAME,
  HOME_HUB_ATTR,
  PACK_PENDING_ATTR,
  PACK_STORAGE_KEY,
} from "@/config/game";
import { siteCopy, siteUrl } from "@/config/site";
import { UI_LANG } from "@/i18n/strings";
import { PACK_PARAM } from "@/lib/entry";
import { SHARE_CARD } from "@/lib/seo";
import { listPacks } from "@/packs";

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

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Android Chrome shrinks the page for the keyboard; iOS ignores this (see useViewportHeight).
  interactiveWidget: "resizes-content",
  themeColor: "#2A2440",
};

const packIds = listPacks().map((p) => p.id);

/**
 * Runs before the first paint: hides the page while a non-default pack is
 * stored (see PACK_PENDING_ATTR), and hides `/`'s language step when the hub
 * will replace it (see HOME_HUB_ATTR; the same rule as `entryFor`: on `/`,
 * a known pack stored). A pack linked from a language page's PLAY
 * (`/?pack=<id>`, see `linkedPack`) counts as stored.
 */
const prePaintScript = `(function(){try{var d=document.documentElement,s=localStorage,p=s.getItem(${JSON.stringify(PACK_STORAGE_KEY)}),q=new URLSearchParams(location.search).get(${JSON.stringify(PACK_PARAM)});if(location.pathname==="/"&&${JSON.stringify(packIds)}.indexOf(q)>=0)p=q;if(p&&p!==${JSON.stringify(DEFAULT_PACK_ID)})d.setAttribute(${JSON.stringify(PACK_PENDING_ATTR)},"");if(location.pathname==="/"&&${JSON.stringify(packIds)}.indexOf(p)>=0)d.setAttribute(${JSON.stringify(HOME_HUB_ATTR)},"")}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang={UI_LANG} className={pixel.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: prePaintScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
