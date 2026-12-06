import { SETTING_KEYS } from "@fluency-arcade/core/config/game";
import {
  VERSUS_MINIGAME_IDS,
  type VersusMinigameId,
} from "@fluency-arcade/core/game/minigames/shared/ids";

import { storedSetting } from "../../lib/storedSetting";

/** Ticked games as stored: their ids in the game grid's order, joined by commas. */
const asStored = (ticked: readonly VersusMinigameId[]) =>
  VERSUS_MINIGAME_IDS.filter((id) => ticked.includes(id)).join(",");

/**
 * Every set of two or more versus games, as stored. `storedSetting` keeps one
 * of a list of values, so each set is one value; a stored set that is no
 * longer on the list (a game left versus) falls back to all games.
 */
const TICK_SETS = VERSUS_MINIGAME_IDS.reduce<VersusMinigameId[][]>(
  (sets, id) => [...sets, ...sets.map((set) => [...set, id])],
  [[]],
)
  .filter((set) => set.length >= 2)
  .map(asStored);

/** The games a RANDOM room draws from, kept in this browser (ADR 0011); a first visit ticks them all. */
const ticksSetting = storedSetting(
  SETTING_KEYS.randomGames,
  TICK_SETS,
  asStored(VERSUS_MINIGAME_IDS),
);

/**
 * The remembered ticks, and a way to remember new ones. A remembered game
 * that can't deal right now shows unticked, so it stays remembered: it is
 * ticked again where it can deal.
 */
export function useRandomGames(): {
  remembered: VersusMinigameId[];
  remember: (
    ticked: readonly VersusMinigameId[],
    dealable: (m: VersusMinigameId) => boolean,
  ) => void;
} {
  const stored = ticksSetting.useValue().split(",");
  const remembered = VERSUS_MINIGAME_IDS.filter((id) => stored.includes(id));

  return {
    remembered,
    remember: (ticked, dealable) => {
      ticksSetting.set(
        asStored([...ticked, ...remembered.filter((m) => !dealable(m))]),
      );
    },
  };
}
