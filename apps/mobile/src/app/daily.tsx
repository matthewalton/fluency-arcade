import {
  type DailyStatus,
  dailyWords,
} from "@fluency-arcade/core/features/daily/daily";
import { loadPack } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQuery } from "@tanstack/react-query";
import { Redirect, useRouter } from "expo-router";
import { Suspense, use, useState } from "react";

import { Screen } from "@/components/Screen";
import { useSignedIn } from "@/features/account/authClient";
import { DailyDuel } from "@/features/daily/DailyDuel";
import { dailyQuery } from "@/features/daily/dailyStatus";
import { useSettings } from "@/features/settings/SettingsProvider";

/** The daily challenge in the chosen language, for a signed-in account. */
export default function Daily() {
  const { packId } = useSettings();
  const signedIn = useSignedIn();

  // No language chosen yet, or a guest, who has no daily challenge: back to the first screen.
  if (packId == null || !signedIn) {
    return <Redirect href="/" />;
  }

  return (
    <Suspense fallback={<Screen>{null}</Screen>}>
      <DailyGate packId={packId} />
    </Suspense>
  );
}

/** Waits for the pack's words and the account's daily status, read on arrival: a status kept from before may be out of date (a daily finished on the web). */
function DailyGate({ packId }: { packId: string }) {
  const pack = use(loadPack(packId));
  const { data, isError, isFetchedAfterMount } = useQuery(
    dailyQuery(packId, true),
  );

  if (!data || !isFetchedAfterMount) {
    // Offline: no day to play, so back to the hub.
    return isError ? <Redirect href="/" /> : <Screen>{null}</Screen>;
  }

  return <DailyRun pack={pack} arrival={data.status} />;
}

/**
 * Only an account that hasn't completed today's challenge comes in; a
 * finished one, or a pack with no set today, goes back to the hub. The gate
 * is for arriving: once the run's own recording has the status read again,
 * the finished run stays on DAILY DONE.
 */
function DailyRun({
  pack,
  arrival,
}: {
  pack: LanguagePack;
  arrival: DailyStatus;
}) {
  const router = useRouter();
  // The status as it stood on arrival, whatever is read after.
  const [{ day, doneToday }] = useState(arrival);

  if (doneToday || dailyWords(pack, day).length === 0) {
    return <Redirect href="/" />;
  }

  return (
    <DailyDuel pack={pack} day={day} onBack={() => router.dismissTo("/")} />
  );
}
