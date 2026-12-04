import type { Metadata } from "next";
import { Suspense } from "react";

import { Brand } from "@/components/Brand";
import { InChosenPack } from "@/features/language/InChosenPack";
import { LanguageStep } from "@/features/language/LanguageStep";
import { LegalLinks } from "@/features/legal/LegalLinks";
import { getShellTranslations } from "@/i18n/shellTranslations";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getShellTranslations();

  return {
    title: t("nav.languagePageTitle"),
    // The same screen `/` shows a first visit: only `/` is indexed.
    robots: { index: false },
  };
}

/** The shell is static; the screen streams in once the chosen pack is read (ADR 0011). */
export default function LanguagePage() {
  return (
    <Suspense
      fallback={
        <LanguageStep
          withBack
          brand={<Brand place="languageStep" />}
          legalLinks={<LegalLinks shell />}
        />
      }
    >
      <InChosenPack>
        <LanguageStep
          withBack
          brand={<Brand place="languageStep" />}
          legalLinks={<LegalLinks />}
        />
      </InChosenPack>
    </Suspense>
  );
}
