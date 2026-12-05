import { useState } from "react";

import { isBotMinigame } from "@/features/bot/botGame";
import { useSpeaks } from "@/features/sound/useVoices";
import { useRandomGames } from "@/features/versus/randomGames";
import { shownTicks } from "@/features/versus/versusRounds";
import {
  canPickRandom,
  dealableHere,
  type GamePick,
  type Picked,
  pressPick,
} from "@/game/gameCards";
import type { VersusMinigameId } from "@/game/minigames/shared/ids";
import type { RaceText } from "@/game/minigames/typing-race/raceText";
import type { Difficulty, Direction } from "@/game/types";
import type { LanguagePack, PackShell } from "@/packs/types";

/**
 * The Versus area's game grid: the game picked, or RANDOM with its ticked
 * games (remembered in this browser), at these settings. A game with nothing
 * to deal is greyed, and in BOT mode (`vsBot`) so are the games bots don't
 * play yet (#445).
 */
export function useVersusPick({
  pack,
  content,
  settings,
  vsBot,
}: {
  pack: PackShell;
  content: LanguagePack | null;
  settings: {
    direction: Direction;
    difficulty: Difficulty;
    raceText: RaceText;
  };
  vsBot: boolean;
}) {
  const { remembered, remember } = useRandomGames();
  // The game picked last stays picked under RANDOM, for when RANDOM is pressed again.
  const [picked, setPicked] = useState<Picked>({
    game: "word-strike",
    random: false,
  });
  const speaks = useSpeaks(pack.meta.target.code);
  const dealsHere = dealableHere(content, settings, speaks);
  const dealable = (m: VersusMinigameId) =>
    dealsHere(m) && (!vsBot || isBotMinigame(m));
  // Word Strike always has words at every difficulty.
  const game = dealable(picked.game) ? picked.game : "word-strike";
  const random = picked.random && canPickRandom(dealable);
  const ticked = shownTicks(dealable, remembered);

  return {
    game,
    random,
    ticked,
    dealable,
    speaks,
    /** Whether the match may play this game: it is picked, or ticked under RANDOM. */
    plays: (m: VersusMinigameId) => (random ? ticked.includes(m) : game === m),
    pick: (p: GamePick) => {
      setPicked(pressPick({ game, random }, p));
    },
    tick: (t: VersusMinigameId[]) => {
      remember(t, dealable);
    },
  };
}
