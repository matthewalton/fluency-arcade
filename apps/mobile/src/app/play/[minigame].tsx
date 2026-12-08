import { DIRECTIONS } from "@fluency-arcade/core/config/game";
import type { Direction } from "@fluency-arcade/core/game/types";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { Suspense, use } from "react";

import { Screen } from "@/components/Screen";
import { Duel } from "@/features/duel/Duel";
import { useSettings } from "@/features/settings/SettingsProvider";
import { useSpeaks } from "@/game/minigames/listening/useDeviceVoices";
import {
  isMinigameId,
  minigamesFor,
  type MobileMinigameId,
} from "@/game/minigames/mobileMinigames";
import { RaceScreen } from "@/game/minigames/typing-race/RaceScreen";

/**
 * The minigame in the route, in the chosen language and settings: a solo
 * duel, or Typing race's run. With `practice` (item ids, space-separated:
 * ids have no spaces), the Wordbook's practice duel of those items, in
 * `direction` when it names one.
 */
export default function Play() {
  const { minigame, practice, direction } = useLocalSearchParams();
  const { packId } = useSettings();

  // No language chosen yet, or a minigame the app doesn't have: back to the first screen.
  if (packId == null || !isMinigameId(minigame)) {
    return <Redirect href="/" />;
  }

  return (
    <Suspense fallback={<Screen>{null}</Screen>}>
      <PlayDuel
        packId={packId}
        minigameId={minigame}
        practice={
          typeof practice === "string"
            ? practice.split(" ").filter(Boolean)
            : null
        }
        way={DIRECTIONS.find((d) => d === direction) ?? null}
      />
    </Suspense>
  );
}

/** The game, once the pack's words and gaps have arrived. */
function PlayDuel({
  packId,
  minigameId,
  practice,
  way,
}: {
  packId: string;
  minigameId: MobileMinigameId;
  /** A practice duel's items; null for a duel of the whole pool. */
  practice: string[] | null;
  /** A practice duel's direction, over the remembered one. */
  way: Direction | null;
}) {
  const router = useRouter();
  const { difficulty, direction } = useSettings();
  const onBack = () => router.dismissTo("/play");
  const onOpenSignIn = () => router.push("/sign-in");
  const pack = use(loadPack(packId));
  const speaks = useSpeaks(pack.meta.target.code);

  // A pack with nothing for this minigame to ask never deals a round, and
  // Listening needs a voice.
  if (!minigamesFor(pack, speaks).includes(minigameId)) {
    return <Redirect href="/play" />;
  }

  if (minigameId === "typing-race") {
    return (
      <RaceScreen
        pack={pack}
        difficulty={difficulty}
        onBack={onBack}
        onOpenSignIn={onOpenSignIn}
      />
    );
  }

  return (
    <Duel
      pack={pack}
      minigameId={minigameId}
      difficulty={difficulty}
      direction={way ?? direction}
      onBack={onBack}
      onOpenSignIn={onOpenSignIn}
      practice={practice}
    />
  );
}
