import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { ChosenPackProvider } from "@/components/ChosenPack";
import { HubScreen } from "@/components/Hub";
import { LanguageStep } from "@/components/LanguageStep";
import { PageSkeleton } from "@/components/PageSkeleton";
import { siteCopy } from "@/config/site";
import { utcDay } from "@/game/daily";
import { indexedMetadata } from "@/lib/seo";
import { hasDailySet, readChosenPack } from "@/server/chosenPack";

const copy = siteCopy();

export const metadata: Metadata = indexedMetadata(copy, "/", copy.homeTitle);

/** The shell is static; the screen streams in once the chosen pack is read (ADR 0011). */
export default function Home() {
  return (
    <Suspense fallback={<PageSkeleton />}>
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

  // Today's UTC day is read per request, not in a prefetch made before midnight.
  await connection();
  const hasDaily = await hasDailySet(packId, utcDay(new Date()));

  return (
    <ChosenPackProvider packId={packId}>
      <HubScreen hasDaily={hasDaily} />
    </ChosenPackProvider>
  );
}
