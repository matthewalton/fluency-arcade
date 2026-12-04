import type { Metadata } from "next";
import { Suspense } from "react";

import { LeaderboardScreen } from "@/components/leaderboard/LeaderboardScreen";
import { ScreenProvider } from "@/components/ScreenAccount";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { strings } from "@/i18n/strings";
import { loadLeaderboards } from "@/server/data/leaderboard";
import { loadScreen } from "@/server/data/screen";

export const metadata: Metadata = {
  title: strings.leaderboard.title,
  // Changes by the minute and by the chosen language: kept out of search.
  robots: { index: false },
};

/** The shell is static; the boards stream in once the chosen pack and the account are read (ADR 0018). */
export default function LeaderboardPage() {
  return (
    <Suspense fallback={<AreaFallback screen="leaderboard" />}>
      <Area />
    </Suspense>
  );
}

/** The leaderboards for the chosen pack, read alongside the account so they arrive together. */
async function Area() {
  const [screen, leaderboards] = await Promise.all([
    loadScreen(),
    loadLeaderboards(),
  ]);

  return (
    <ScreenProvider {...screen}>
      <LeaderboardScreen leaderboards={leaderboards} />
    </ScreenProvider>
  );
}
