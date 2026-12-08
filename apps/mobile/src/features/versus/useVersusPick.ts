import {
  canPickRandom,
  dealableHere,
  type GamePick,
  type Picked,
  pressPick,
} from "@fluency-arcade/core/features/versus/gameCards";
import { shownTicks } from "@fluency-arcade/core/features/versus/versusRounds";
import {
  VERSUS_MINIGAME_IDS,
  type VersusMinigameId,
} from "@fluency-arcade/core/game/minigames/shared/ids";
import type { RaceText } from "@fluency-arcade/core/game/minigames/typing-race/raceText";
import type { Difficulty, Direction } from "@fluency-arcade/core/game/types";
import type { LanguagePack, PackShell } from "@fluency-arcade/core/packs/types";
import { useState } from "react";

import { useSpeaks } from "@/game/minigames/listening/useDeviceVoices";

/**
 * The Versus page's game grid, as the web's `useVersusPick`: the game picked,
 * or RANDOM with its ticked games, at these settings. A game with nothing to
 * deal is greyed. RANDOM's ticks last while the app is open (the web keeps
 * them in the browser); the app remembers only the settings it lists.
 */
export function useVersusPick(
  pack: PackShell,
  content: LanguagePack | null,
  settings: {
    direction: Direction;
    difficulty: Difficulty;
    raceText: RaceText;
  },
) {
  // The game picked last stays picked under RANDOM, for when RANDOM is pressed again.
  const [picked, setPicked] = useState<Picked>({
    game: "word-strike",
    random: false,
  });
  const [remembered, setRemembered] =
    useState<readonly VersusMinigameId[]>(VERSUS_MINIGAME_IDS);
  const speaks = useSpeaks(pack.meta.target.code);
  const dealable = dealableHere(content, settings, speaks);
  // Word Strike always has words at every difficulty.
  const game = dealable(picked.game) ? picked.game : "word-strike";
  const random = picked.random && canPickRandom(dealable);
  const ticked = shownTicks(dealable, remembered);

  return {
    game,
    random,
    ticked,
    dealable,
    /** Whether the match may play this game: it is picked, or ticked under RANDOM. */
    plays: (m: VersusMinigameId) => (random ? ticked.includes(m) : game === m),
    pick: (p: GamePick) => setPicked(pressPick({ game, random }, p)),
    // A remembered game that can't deal now stays remembered, ticked again where it can.
    tick: (next: VersusMinigameId[]) =>
      setRemembered([...next, ...remembered.filter((m) => !dealable(m))]),
  };
}
