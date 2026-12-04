import type { Metadata } from "next";
import { Suspense } from "react";

import { ScreenProvider } from "@/components/ScreenAccount";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { siteCopy } from "@/config/site";
import { loadStudy } from "@/features/study/server/data/missed";
import { StudyAreaScreen } from "@/features/study/StudyArea";
import { PackInterfaceText } from "@/i18n/PackInterfaceText";
import { getShellTranslations } from "@/i18n/shellTranslations";
import { indexedMetadata } from "@/lib/seo";
import { loadScreen } from "@/server/data/screen";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getShellTranslations();

  return indexedMetadata(await siteCopy(), "/study", t("studyArea.title"));
}

/** The shell is static; the screen streams in once the chosen pack and the account are read (ADR 0011). */
export default function StudyPage() {
  return (
    <Suspense fallback={<AreaFallback screen="study" />}>
      <Area />
    </Suspense>
  );
}

/** The Study area, its panels read alongside the account so they arrive together. */
async function Area() {
  const [screen, study] = await Promise.all([loadScreen(), loadStudy()]);

  return (
    <ScreenProvider {...screen}>
      <PackInterfaceText>
        <StudyAreaScreen study={study} />
      </PackInterfaceText>
    </ScreenProvider>
  );
}
