import { loadPack } from "@fluency-arcade/core/packs/index";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { Suspense, use } from "react";

import { Screen } from "@/components/Screen";
import { Duel } from "@/features/duel/Duel";
import { useSettings } from "@/features/settings/SettingsProvider";
import {
  isMinigameId,
  minigamesFor,
  type MobileMinigameId,
} from "@/game/minigames/mobileMinigames";

/** A solo duel of the minigame in the route, in the chosen language and difficulty. */
export default function Play() {
  const { minigame } = useLocalSearchParams();
  const { packId } = useSettings();

  // No language chosen yet, or a minigame the app doesn't have: back to the first screen.
  if (packId == null || !isMinigameId(minigame)) {
    return <Redirect href="/" />;
  }

  return (
    <Suspense fallback={<Screen>{null}</Screen>}>
      <PlayDuel packId={packId} minigameId={minigame} />
    </Suspense>
  );
}

/** The duel, once the pack's words and gaps have arrived. */
function PlayDuel({
  packId,
  minigameId,
}: {
  packId: string;
  minigameId: MobileMinigameId;
}) {
  const router = useRouter();
  const { difficulty } = useSettings();
  const pack = use(loadPack(packId));

  // A pack with nothing for this minigame to ask never deals a round.
  if (!minigamesFor(pack).includes(minigameId)) {
    return <Redirect href="/" />;
  }

  return (
    <Duel
      pack={pack}
      minigameId={minigameId}
      difficulty={difficulty}
      onBack={() => router.dismissTo("/")}
      onOpenSignIn={() => router.push("/sign-in")}
    />
  );
}
