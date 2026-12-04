import type { Metadata } from "next";
import { Suspense } from "react";

import { ScreenProvider } from "@/components/ScreenAccount";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { siteCopy } from "@/config/site";
import { loadGauntletBests } from "@/features/gauntlet/server/data/gauntlet";
import { SinglePlayerScreen } from "@/features/single-player/SingleArea";
import { defaultStrings } from "@/i18n/interfaceText";
import { indexedMetadata } from "@/lib/seo";
import { loadScreen } from "@/server/data/screen";

export const metadata: Metadata = indexedMetadata(
  siteCopy(),
  "/play",
  defaultStrings.nav.singleTitle,
);

/** The shell is static; the screen streams in once the chosen pack and the account are read (ADR 0011). */
export default function PlayPage() {
  return (
    <Suspense fallback={<AreaFallback screen="single" />}>
      <Area />
    </Suspense>
  );
}

/** The Single player area, the account's best Gauntlet runs read alongside the account so they arrive together. */
async function Area() {
  const [screen, bestRuns] = await Promise.all([
    loadScreen(),
    loadGauntletBests(),
  ]);

  return (
    <ScreenProvider {...screen}>
      <SinglePlayerScreen bestRuns={bestRuns} />
    </ScreenProvider>
  );
}
