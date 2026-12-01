"use client";

import { useSyncExternalStore, type CSSProperties } from "react";
import { preconnect, preload } from "react-dom";
import { fallbackFaceCss, fontStack, packFontsHref } from "@/packs";
import type { LanguagePack } from "@/packs/types";

const noSubscribe = () => () => {};

/**
 * The pack's word font: its resized local fallback, and its stylesheet if it
 * comes from Google Fonts (ADR 0003). The stylesheet must not hold up the
 * first paint: the static page only preloads it, and the stylesheet itself
 * is added once the page has hydrated, by when it has arrived. Until the
 * font loads the fallback shows (`display=swap`), sized like the font so
 * nothing moves when it swaps in. A screen first rendered in the browser
 * adds the stylesheet at once.
 */
export function PackFonts({ pack }: { pack: LanguagePack }) {
  const hydrated = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
  const spec = pack.meta.fonts.words;
  const face = fallbackFaceCss(spec);
  const href = packFontsHref(pack);
  if (href) {
    preconnect("https://fonts.gstatic.com", { crossOrigin: "" });
    preload(href, { as: "style" });
  }
  return (
    <>
      {face && (
        <style href={`fallback-${spec.family}`} precedence="default">
          {face}
        </style>
      )}
      {href && hydrated && <link rel="stylesheet" href={href} precedence="default" />}
    </>
  );
}

/** CSS variables a page sets from its pack: `--font-words`. */
export function packVars(pack: LanguagePack): CSSProperties {
  return { "--font-words": fontStack(pack.meta.fonts.words) } as CSSProperties;
}
