import type { Metadata } from "next";
import { Suspense } from "react";

import { ChosenPackProvider } from "@/components/ChosenPack";
import { HubScreen } from "@/components/Hub";
import { LanguageStep } from "@/components/LanguageStep";
import { HubFallback } from "@/components/ScreenFallbacks";
import { siteCopy } from "@/config/site";
import { indexedMetadata } from "@/lib/seo";
import {
  currentUtcDay,
  hasDailySet,
  readChosenPack,
} from "@/server/chosenPack";

const copy = siteCopy();

export const metadata: Metadata = indexedMetadata(copy, "/", copy.homeTitle);

/** The shell is static; the screen streams in once the chosen pack is read (ADR 0011). */
export default function Home() {
  return (
    <Suspense fallback={<HubFallback />}>
      <Entry />
    </Suspense>
  );
}

/** `/`: the language step until a language is chosen in this browser, then the hub. */
async function Entry() {
  const packId = await readChosenPack();

  if (packId == null) {
    return (
      <ChosenPackProvider packId={null}>
        <LanguageStep />
      </ChosenPackProvider>
    );
  }

  const hasDaily = await hasDailySet(packId, await currentUtcDay());

  return (
    <ChosenPackProvider packId={packId}>
      <HubScreen hasDaily={hasDaily} />
    </ChosenPackProvider>
  );
}
