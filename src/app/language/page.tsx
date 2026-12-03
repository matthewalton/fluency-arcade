import type { Metadata } from "next";
import { Suspense } from "react";

import { InChosenPack } from "@/components/InChosenPack";
import { LanguageStep } from "@/components/LanguageStep";
import { PageSkeleton } from "@/components/PageSkeleton";
import { strings } from "@/i18n/strings";

export const metadata: Metadata = {
  title: strings.nav.languagePageTitle,
  // The same screen `/` shows a first visit: only `/` is indexed.
  robots: { index: false },
};

/** The shell is static; the screen streams in once the chosen pack is read (ADR 0011). */
export default function LanguagePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <InChosenPack>
        <LanguageStep withBack />
      </InChosenPack>
    </Suspense>
  );
}
