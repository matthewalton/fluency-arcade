import { Redirect } from "expo-router";

import { useSignedIn } from "@/features/account/authClient";
import { useSettings } from "@/features/settings/SettingsProvider";
import { Wordbook } from "@/features/wordbook/Wordbook";

/** The signed-in account's Wordbook in the chosen language. */
export default function WordbookPage() {
  const { packId } = useSettings();
  const signedIn = useSignedIn();

  // No language chosen yet, or a guest, who keeps no Wordbook: back to the first screen.
  if (packId == null || !signedIn) {
    return <Redirect href="/" />;
  }

  return <Wordbook packId={packId} />;
}
