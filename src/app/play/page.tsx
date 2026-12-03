import type { Metadata } from "next";
import { Suspense } from "react";

import { InChosenPack } from "@/components/InChosenPack";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { SinglePlayerScreen } from "@/components/SingleArea";
import { siteCopy } from "@/config/site";
import { strings } from "@/i18n/strings";
import { indexedMetadata } from "@/lib/seo";

export const metadata: Metadata = indexedMetadata(
  siteCopy(),
  "/play",
  strings.nav.singleTitle,
);

/** The shell is static; the screen streams in once the chosen pack is read (ADR 0011). */
export default function PlayPage() {
  return (
    <Suspense fallback={<AreaFallback screen="single" />}>
      <InChosenPack>
        <SinglePlayerScreen />
      </InChosenPack>
    </Suspense>
  );
}
