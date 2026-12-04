import { DIFFICULTIES, MAX_TIER } from "@/config/game";
import {
  GAME_MINIGAME,
  type GameFilter,
  type RunFilter,
  type WhenFilter,
} from "@/features/wordbook/wordbookFilter";
import type { Strings } from "@/i18n/en";

export const whenName = (w: WhenFilter, { wordbook: s }: Strings): string =>
  ({ all: s.filterAll, "7": s.when7, "30": s.when30 })[w];

export const runName = (r: RunFilter, { wordbook: s }: Strings): string =>
  ({ any: s.runAny, "2": s.run2, "3": s.run3 })[r];

export const gameName = (g: GameFilter, strings: Strings) =>
  g === "all"
    ? strings.wordbook.filterAll
    : strings.modes[GAME_MINIGAME[g]].toUpperCase();

/** The difficulty a tier is shown as, named as the duel setup names it: the one whose top tier it is. */
export function tierName(n: number, strings: Strings): string {
  const difficulty = DIFFICULTIES.find((d) => MAX_TIER[d] === n);

  return difficulty ? strings.difficulty.names[difficulty] : String(n);
}
