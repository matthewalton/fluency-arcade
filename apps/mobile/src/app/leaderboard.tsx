import { Redirect } from "expo-router";

import { Leaderboard } from "@/features/leaderboard/Leaderboard";
import { useSettings } from "@/features/settings/SettingsProvider";

/** The Gauntlet leaderboards of the chosen language, reached from the Gauntlet card and its game over. */
export default function LeaderboardRoute() {
  const { packId } = useSettings();

  // No language chosen yet: back to the first screen, which asks for one.
  if (packId == null) {
    return <Redirect href="/" />;
  }

  return <Leaderboard packId={packId} />;
}
