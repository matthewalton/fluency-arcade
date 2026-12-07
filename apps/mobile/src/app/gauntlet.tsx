import { offersGauntlet } from "@fluency-arcade/core/features/gauntlet/gauntlet";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { Redirect, useRouter } from "expo-router";
import { Suspense, use } from "react";

import { Screen } from "@/components/Screen";
import { Gauntlet } from "@/features/gauntlet/Gauntlet";
import { useSettings } from "@/features/settings/SettingsProvider";
import { useSpeaks } from "@/game/minigames/listening/useDeviceVoices";
import { roundMinigamesFor } from "@/game/minigames/mobileMinigames";

/** A Gauntlet run in the chosen language and mode. */
export default function GauntletRoute() {
  const { packId } = useSettings();

  // No language chosen yet: back to the first screen.
  if (packId == null) {
    return <Redirect href="/" />;
  }

  return (
    <Suspense fallback={<Screen>{null}</Screen>}>
      <PlayGauntlet packId={packId} />
    </Suspense>
  );
}

/** The run, once the pack's words and gaps and the device's voices say which minigames it deals. */
function PlayGauntlet({ packId }: { packId: string }) {
  const router = useRouter();
  const { gauntletMode } = useSettings();
  const pack = use(loadPack(packId));
  const speaks = useSpeaks(pack.meta.target.code);
  const games = roundMinigamesFor(pack, speaks);

  // Too few games for a run, which never deals one twice in a row.
  if (!offersGauntlet(games)) {
    return <Redirect href="/play" />;
  }

  return (
    <Gauntlet
      pack={pack}
      games={games}
      mode={gauntletMode}
      onBack={() => router.dismissTo("/play")}
      onOpenSignIn={() => router.push("/sign-in")}
      onOpenLeaderboard={() => router.push("/leaderboard")}
    />
  );
}
