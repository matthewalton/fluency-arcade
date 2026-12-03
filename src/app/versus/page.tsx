import type { Metadata } from "next";
import { Suspense } from "react";

import { ScreenProvider } from "@/components/ScreenAccount";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { VersusAreaScreen } from "@/components/VersusArea";
import { siteCopy } from "@/config/site";
import { strings } from "@/i18n/strings";
import { indexedMetadata } from "@/lib/seo";
import { loadScreen } from "@/server/data/screen";
import { loadVersusSlot } from "@/server/data/versusRecord";

export const metadata: Metadata = indexedMetadata(
  siteCopy(),
  "/versus",
  strings.versusArea.title,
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
  const [screen, record] = await Promise.all([loadScreen(), readRecord()]);

  return (
    <ScreenProvider {...screen}>
      <VersusAreaScreen record={record} />
    </ScreenProvider>
  );
}

async function readRecord() {
  try {
    return await loadVersusSlot();
  } catch (error) {
    // The record slot says it couldn't load; the cause goes to the server log.
    console.error(error);

    return "failed" as const;
  }
}
