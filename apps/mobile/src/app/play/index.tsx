import { Redirect } from "expo-router";

import { useSettings } from "@/features/settings/SettingsProvider";
import { SinglePlayer } from "@/features/single-player/SinglePlayer";

/** The Single player area, in the chosen language. */
export default function Play() {
  const { packId } = useSettings();

  // No language chosen yet: back to the first screen, which asks for one.
  if (packId == null) {
    return <Redirect href="/" />;
  }

  return <SinglePlayer packId={packId} />;
}
