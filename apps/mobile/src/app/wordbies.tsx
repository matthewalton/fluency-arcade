import { WORDBIES_ID } from "@fluency-arcade/core/config/game";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { useQuery } from "@tanstack/react-query";
import { Redirect, useRouter } from "expo-router";
import { Suspense, use } from "react";

import { Screen } from "@/components/Screen";
import { useSignedIn } from "@/features/account/authClient";
import { bestQuery } from "@/features/duel/accountSaves";
import { useSettings } from "@/features/settings/SettingsProvider";
import { Wordbies } from "@/features/wordbies/Wordbies";

/** A Wordbies run in the chosen language, at the Single player area's difficulty and Word Strike's direction. */
export default function WordbiesPage() {
  const { packId } = useSettings();

  // No language chosen yet: back to the first screen, which asks for one.
  if (packId == null) {
    return <Redirect href="/" />;
  }

  return (
    <Suspense fallback={<Screen>{null}</Screen>}>
      <WordbiesRun packId={packId} />
    </Suspense>
  );
}

/**
 * The run, once the pack's words have arrived and a signed-in account's best
 * has been read, so BEST shows from the first frame. A read that fails
 * (offline) starts the run with no best, at once, rather than retrying.
 */
function WordbiesRun({ packId }: { packId: string }) {
  const router = useRouter();
  const { difficulty, direction } = useSettings();
  const pack = use(loadPack(packId));
  const { data: best = null, isLoading } = useQuery({
    ...bestQuery(packId, WORDBIES_ID, useSignedIn()),
    retry: false,
  });

  if (isLoading) {
    return <Screen>{null}</Screen>;
  }

  return (
    <Wordbies
      pack={pack}
      difficulty={difficulty}
      direction={direction}
      best={best}
      onBack={() => router.dismissTo("/single-player")}
    />
  );
}
