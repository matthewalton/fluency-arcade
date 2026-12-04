import type { Metadata } from "next";
import { Suspense } from "react";

import { InChosenPack } from "@/features/language/InChosenPack";
import { LanguageStep } from "@/features/language/LanguageStep";
import { defaultStrings } from "@/i18n/interfaceText";

export const metadata: Metadata = {
  title: defaultStrings.nav.languagePageTitle,
  // The same screen `/` shows a first visit: only `/` is indexed.
  robots: { index: false },
};

/** The shell is static; the screen streams in once the chosen pack is read (ADR 0011). */
export default function LanguagePage() {
  return (
    <Suspense fallback={<LanguageStep withBack />}>
      <InChosenPack>
        <LanguageStep withBack />
      </InChosenPack>
    </Suspense>
  );
}
