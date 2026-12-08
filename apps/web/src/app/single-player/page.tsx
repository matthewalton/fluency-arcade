import { wordbiesBest } from "@fluency-arcade/core/features/wordbies/wordbies";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { ScreenProvider } from "@/components/ScreenAccount";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { AreaScreen } from "@/features/hub/AreaScreen";
import { SinglePlayerDoors } from "@/features/single-player/SinglePlayerDoors";
import { loadScreen } from "@/server/data/screen";

/** The doors to `/play` and `/wordbies`: only `/play` is indexed. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();

  return {
    title: t("nav.singleTitle"),
    robots: { index: false },
  };
}

/** The shell is static; the doors stream in with the account's best Wordbies score once the pack and the account are read (ADR 0011). */
export default function SinglePlayerPage() {
  return (
    <Suspense
      fallback={
        <AreaFallback screen="singlePlayer">
          <SinglePlayerDoors />
        </AreaFallback>
      }
    >
      <Area />
    </Suspense>
  );
}

/** The Single player doors page (#595): Wordbies and the minigames. Guests play too; only an account has a best. */
async function Area() {
  const screen = await loadScreen();
  // Null for a guest; an account with no run yet has a best of 0, as in a duel.
  const best = screen.account.bests && wordbiesBest(screen.account.bests);

  return (
    <ScreenProvider {...screen}>
      <AreaScreen screen="singlePlayer">
        <SinglePlayerDoors best={best} />
      </AreaScreen>
    </ScreenProvider>
  );
}
