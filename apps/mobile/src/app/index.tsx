import { Hub } from "@/features/hub/Hub";
import { LanguageStep } from "@/features/language/LanguageStep";
import { useSettings } from "@/features/settings/SettingsProvider";

/** The first screen: the language step until a language is chosen, then the hub. */
export default function Home() {
  const { packId } = useSettings();

  return packId == null ? <LanguageStep /> : <Hub packId={packId} />;
}
