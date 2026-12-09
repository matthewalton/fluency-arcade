import { Redirect } from "expo-router";

import { Multiplayer } from "@/features/multiplayer/Multiplayer";
import { useSettings } from "@/features/settings/SettingsProvider";

/** The Multiplayer page. */
export default function MultiplayerPage() {
  const { packId } = useSettings();

  // No language chosen yet: back to the first screen, which asks for one.
  if (packId == null) {
    return <Redirect href="/" />;
  }

  return <Multiplayer />;
}
