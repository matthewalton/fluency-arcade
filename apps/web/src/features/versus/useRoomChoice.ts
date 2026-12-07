import {
  canPickRandom,
  dealableHere,
  type GamePick,
  pressPick,
} from "@fluency-arcade/core/features/versus/gameCards";
import {
  isSameChoice,
  type RoomChoice,
  shownTicks,
} from "@fluency-arcade/core/features/versus/versusRounds";
import type { VersusMinigameId } from "@fluency-arcade/core/game/minigames/shared/ids";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useOptimistic, useTransition } from "react";

import { useSoloSettings } from "@/features/single-player/soloSettings";
import { useRandomGames } from "@/features/versus/randomGames";
import { raceTextSetting } from "@/game/minigames/typing-race/raceTextSetting";

/**
 * The room settings dialog's choice: what it shows (optimistically, until the
 * server's reply), and the changes PLAYER 1 makes, each sent at once. The
 * difficulty, direction and RANDOM's ticks also become the remembered ones.
 * `speaks`: the browser has a voice for the pack's language, so it offers Listening.
 */
export function useRoomChoice(
  settings: RoomChoice,
  content: LanguagePack | null,
  speaks: boolean,
  onChange: (settings: RoomChoice) => Promise<void>,
) {
  const solo = useSoloSettings();
  const { remembered, remember } = useRandomGames();
  const [shown, show] = useOptimistic(settings);
  const [, startTransition] = useTransition();
  const dealableIn = (s: RoomChoice) => dealableHere(content, s, speaks);
  const ticks = (s: RoomChoice) =>
    shownTicks(dealableIn(s), s.random ?? remembered);

  const send = (next: RoomChoice) => {
    const { minigame, difficulty, direction, raceText } = next;
    const dealable = dealableIn(next);
    const random = next.random && canPickRandom(dealable) ? ticks(next) : null;
    // Only the room's settings go to the server, never the rest of the
    // snapshot. A choice with nothing to deal at the new difficulty falls
    // back to Word Strike, as in the Versus area.
    const settled: RoomChoice = {
      minigame: random || dealable(minigame) ? minigame : "word-strike",
      difficulty,
      direction,
      raceText,
      random,
    };

    // Picking what is already shown (the picked card again, the same difficulty) changes nothing.
    if (isSameChoice(settled, shown)) {
      return;
    }

    solo.setDifficulty(difficulty);
    solo.setDirection(direction);
    raceTextSetting.set(raceText);
    startTransition(async () => {
      show(settled);
      await onChange(settled);
    });
  };

  const picked: GamePick = shown.random ? "random" : shown.minigame;

  // Pressing RANDOM again goes back to one game: the one drawn for this match.
  const pick = (p: GamePick) => {
    const next = pressPick(
      { game: shown.minigame, random: shown.random != null },
      p,
    );

    send({
      ...shown,
      minigame: next.game,
      random: next.random ? ticks(shown) : null,
    });
  };

  const tick = (ticked: VersusMinigameId[]) => {
    remember(ticked, dealableIn(shown));
    send({ ...shown, random: ticked });
  };

  return {
    shown,
    picked,
    ticks,
    dealable: dealableIn(shown),
    send,
    pick,
    tick,
  };
}
