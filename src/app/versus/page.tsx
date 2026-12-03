import type { Metadata } from "next";
import { Suspense } from "react";

import { InChosenPack } from "@/components/InChosenPack";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { VersusAreaScreen } from "@/components/VersusArea";
import { siteCopy } from "@/config/site";
import { strings } from "@/i18n/strings";
import { indexedMetadata } from "@/lib/seo";

export const metadata: Metadata = indexedMetadata(
  siteCopy(),
  "/versus",
  strings.versusArea.title,
);

/** The shell is static; the screen streams in once the chosen pack is read (ADR 0011). */
export default function VersusPage() {
  return (
    <Suspense fallback={<AreaFallback screen="versus" />}>
      <InChosenPack>
        <VersusAreaScreen />
      </InChosenPack>
    </Suspense>
  );
}
