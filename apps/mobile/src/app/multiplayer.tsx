import { Redirect } from "expo-router";

import { useSignedIn } from "@/features/account/authClient";
import { Multiplayer } from "@/features/multiplayer/Multiplayer";
import { useSettings } from "@/features/settings/SettingsProvider";

/** The Multiplayer page, for a signed-in account. */
export default function MultiplayerPage() {
  const { packId } = useSettings();
  const signedIn = useSignedIn();

  // No language chosen yet, or a guest, who can't play Versus (#519): back to the first screen.
  if (packId == null || !signedIn) {
    return <Redirect href="/" />;
  }

  return <Multiplayer />;
}
