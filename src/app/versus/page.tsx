import type { Metadata } from "next";
import { Suspense } from "react";

import { ScreenProvider } from "@/components/ScreenAccount";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { siteCopy } from "@/config/site";
import { loadVersusSlot } from "@/features/versus/server/data/versusRecord";
import { VersusAreaScreen } from "@/features/versus/VersusArea";
import { defaultStrings } from "@/i18n/interfaceText";
import { indexedMetadata } from "@/lib/seo";
import { loadScreen } from "@/server/data/screen";

export const metadata: Metadata = indexedMetadata(
  siteCopy(),
  "/versus",
  defaultStrings.versusArea.title,
);

/** The shell is static; the screen streams in once the chosen pack and the account are read (ADR 0011). */
export default function VersusPage() {
  return (
    <Suspense fallback={<AreaFallback screen="versus" />}>
      <Area />
    </Suspense>
  );
}

/** The Versus area, with the account's versus record read alongside the account. */
async function Area() {
  const [screen, record] = await Promise.all([loadScreen(), loadVersusSlot()]);

  return (
    <ScreenProvider {...screen}>
      <VersusAreaScreen record={record} />
    </ScreenProvider>
  );
}
