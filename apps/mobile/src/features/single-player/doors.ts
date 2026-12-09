import { padScore } from "@fluency-arcade/core/game/duel";

/**
 * The Single player doors page's doors (round 53, `Wd53DoorsApp`), in order:
 * where each opens, whether it is the white card, and its interface text keys.
 */
export const DOORS = [
  {
    id: "wordbies",
    route: "/wordbies",
    light: false,
    name: "wordbies.name",
    line: "singlePlayer.wordbiesLine",
    action: "singlePlayer.wordbiesAction",
  },
  {
    id: "minigames",
    route: "/play",
    light: true,
    name: "singlePlayer.minigames",
    line: "singlePlayer.minigamesLine",
    action: "singlePlayer.minigamesAction",
  },
] as const;

/** WORDBIES' best plate: an account's best as four digits, or none for a guest and until it loads. */
export const bestPlate = (best: number | null | undefined): string | null =>
  best == null ? null : padScore(best);
