import type { Metadata } from "next";
import { Suspense } from "react";

import { ChosenPackProvider } from "@/components/ChosenPack";
import { HubScreen } from "@/components/Hub";
import { LanguageStep } from "@/components/LanguageStep";
import { ScreenProvider } from "@/components/ScreenAccount";
import { HubFallback } from "@/components/ScreenFallbacks";
import { siteCopy } from "@/config/site";
import { indexedMetadata } from "@/lib/seo";
import {
  currentUtcDay,
  hasDailySet,
  readChosenPack,
} from "@/server/chosenPack";
import { loadHub } from "@/server/data/hub";
import { loadScreen } from "@/server/data/screen";

const copy = siteCopy();

export const metadata: Metadata = indexedMetadata(copy, "/", copy.homeTitle);

/**
 * The shell is static; the screen streams in once the chosen pack and the
 * account are read (ADR 0011), the hub's cards with their account lines.
 */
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

  const [screen, hub, hasDaily] = await Promise.all([
    loadScreen(),
    loadHub(),
    readHasDaily(packId),
  ]);

  return (
    <ScreenProvider {...screen}>
      <HubScreen hasDaily={hasDaily} hub={hub} />
    </ScreenProvider>
  );
}

async function readHasDaily(packId: string) {
  return hasDailySet(packId, await currentUtcDay());
}
