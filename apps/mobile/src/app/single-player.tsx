import { Redirect } from "expo-router";

import { useSettings } from "@/features/settings/SettingsProvider";
import { SinglePlayerDoors } from "@/features/single-player/SinglePlayerDoors";

/** The Single player doors page, in the chosen language. */
export default function SinglePlayerPage() {
  const { packId } = useSettings();

  // No language chosen yet: back to the first screen, which asks for one.
  if (packId == null) {
    return <Redirect href="/" />;
  }

  return <SinglePlayerDoors packId={packId} />;
}
