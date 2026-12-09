import { Redirect } from "expo-router";

import { useSettings } from "@/features/settings/SettingsProvider";
import { Wordbook } from "@/features/wordbook/Wordbook";

/** The account's Wordbook in the chosen language. */
export default function WordbookPage() {
  const { packId } = useSettings();

  // No language chosen yet: back to the first screen, which asks for one.
  if (packId == null) {
    return <Redirect href="/" />;
  }

  return <Wordbook packId={packId} />;
}
