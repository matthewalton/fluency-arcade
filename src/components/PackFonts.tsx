import { preconnect, preload } from "react-dom";

import { fallbackFaceCss, packFontsHref } from "@/packs";
import type { PackShell } from "@/packs/types";

import { DeferredStylesheet } from "./DeferredStylesheet";

/**
 * The pack's word font: its resized local fallbacks, and its stylesheet if it
 * comes from Google Fonts (ADR 0003). The stylesheet must not hold up the
 * first paint: the static page only preloads it, and `DeferredStylesheet`
 * adds the stylesheet itself once the page has hydrated, by when it has
 * arrived. Until the font loads the fallback shows (`display=swap`), sized
 * like the font so nothing moves when it swaps in.
 */
export function PackFonts({ pack }: { pack: PackShell }) {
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
      {href && <DeferredStylesheet href={href} />}
    </>
  );
}
