import type { Metadata } from "next";

import { LanguageStep } from "@/components/LanguageStep";
import { strings } from "@/i18n/strings";

export const metadata: Metadata = {
  title: strings.nav.languagePageTitle,
  // The same screen `/` shows a first visit: only `/` is indexed.
  robots: { index: false },
};

/** Static like the hub: the chosen language is read in the browser. */
export default function LanguagePage() {
  return <LanguageStep withBack />;
}
