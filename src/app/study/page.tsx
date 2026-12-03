import type { Metadata } from "next";
import { Suspense } from "react";

import { InChosenPack } from "@/components/InChosenPack";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { StudyAreaScreen } from "@/components/StudyArea";
import { siteCopy } from "@/config/site";
import { strings } from "@/i18n/strings";
import { indexedMetadata } from "@/lib/seo";

export const metadata: Metadata = indexedMetadata(
  siteCopy(),
  "/study",
  strings.studyArea.title,
);

/** The shell is static; the screen streams in once the chosen pack is read (ADR 0011). */
export default function StudyPage() {
  return (
    <Suspense fallback={<AreaFallback screen="study" />}>
      <InChosenPack>
        <StudyAreaScreen />
      </InChosenPack>
    </Suspense>
  );
}
