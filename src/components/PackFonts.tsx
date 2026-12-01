"use client";

import { useSyncExternalStore, type CSSProperties } from "react";
import { preconnect, preload } from "react-dom";
import { fontStack, packFontsHref } from "@/packs";
import type { LanguagePack } from "@/packs/types";

const noSubscribe = () => () => {};

/**
 * The pack's word font stylesheet, if it comes from Google Fonts (ADR 0003).
 * It must not hold up the first paint: the static page only preloads it, and
 * the stylesheet itself is added once the page has hydrated, by when it has
 * arrived. Until the font loads, the pack's fallback stack shows
 * (`display=swap`). A screen first rendered in the browser adds it at once.
 */
export function PackFonts({ pack }: { pack: LanguagePack }) {
  const hydrated = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
  const href = packFontsHref(pack);
  if (!href) return null;
  preconnect("https://fonts.gstatic.com", { crossOrigin: "" });
  preload(href, { as: "style" });
  return hydrated ? <link rel="stylesheet" href={href} precedence="default" /> : null;
}

/** CSS variables a page sets from its pack: `--font-words`. */
export function packVars(pack: LanguagePack): CSSProperties {
  return { "--font-words": fontStack(pack.meta.fonts.words) } as CSSProperties;
}
