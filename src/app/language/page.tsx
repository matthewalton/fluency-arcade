import type { Metadata } from "next";
import { Suspense } from "react";

import { Brand } from "@/components/Brand";
import { LanguageStep } from "@/features/language/LanguageStep";
import { PlayerLanguageStep } from "@/features/language/PlayerLanguageStep";
import { LegalLinks } from "@/features/legal/LegalLinks";
import { DEFAULT_INTERFACE_LANG } from "@/i18n/interfaceLang";
import { getShellTranslations } from "@/i18n/shellTranslations";
import { listPacksFor } from "@/packs";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getShellTranslations();

  return {
    title: t("nav.languagePageTitle"),
    // The same screen `/` shows a first visit: only `/` is indexed.
    robots: { index: false },
  };
}

/**
 * The shell is static; the screen streams in once the player language and
 * the chosen pack are read (ADR 0011, ADR 0022). The fallback's words and
 * tiles hold their place unseen until then.
 */
export default function LanguagePage() {
  return (
    <Suspense
      fallback={
        <LanguageStep
          shell
          withBack
          packs={listPacksFor(DEFAULT_INTERFACE_LANG).map((p) => p.id)}
          brand={<Brand place="languageStep" />}
          legalLinks={<LegalLinks shell />}
        />
      }
    >
      <PlayerLanguageStep withBack />
    </Suspense>
  );
}
