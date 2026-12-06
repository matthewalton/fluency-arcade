import type { Metadata } from "next";
import { Suspense } from "react";

import { ScreenProvider } from "@/components/ScreenAccount";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { siteCopy } from "@/config/site";
import { loadGauntletBests } from "@/features/gauntlet/server/data/gauntlet";
import { SinglePlayerScreen } from "@/features/single-player/SingleArea";
import { SingleSkeleton } from "@/features/single-player/SingleSkeleton";
import { loadChosenMissedLists } from "@/features/study/server/data/missed";
import { PackInterfaceText } from "@/i18n/PackInterfaceText";
import { getShellTranslations } from "@/i18n/shellTranslations";
import { indexedMetadata } from "@/lib/seo";
import { loadScreen } from "@/server/data/screen";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getShellTranslations();

  return indexedMetadata(await siteCopy(), "/play", t("nav.singleTitle"));
}

/** The shell is static; the screen streams in once the chosen pack and the account are read (ADR 0011). */
export default function PlayPage() {
  return (
    <Suspense
      fallback={
        <AreaFallback screen="single">
          <SingleSkeleton />
        </AreaFallback>
      }
    >
      <Area />
    </Suspense>
  );
}

/**
 * The Single player area, the account's best Gauntlet runs and missed items
 * read alongside the account so they arrive together: a practice duel from
 * the Wordbook deals the missed items from its first START.
 */
async function Area() {
  const [screen, bestRuns, missed] = await Promise.all([
    loadScreen(),
    loadGauntletBests(),
    loadChosenMissedLists(),
  ]);

  return (
    <ScreenProvider {...screen}>
      <PackInterfaceText>
        <SinglePlayerScreen bestRuns={bestRuns} missed={missed} />
      </PackInterfaceText>
    </ScreenProvider>
  );
}
