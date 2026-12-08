import { ARENA_ID, WORDBIES_ID } from "../config/game.ts";
import {
  MINIGAME_PROMPT_KINDS,
  type MinigameId,
} from "./minigames/shared/ids.ts";

/** A mode's name from the interface text: an app's translator (next-intl's on the web, use-intl's in the mobile app), which reads these keys. */
export type ModeCopy = (
  key: `modes.${MinigameId}` | "wordbies.title" | "arena.title",
) => string;

const isMinigameId = (id: string): id is MinigameId =>
  Object.hasOwn(MINIGAME_PROMPT_KINDS, id);

/**
 * A minigame's name by its id, Wordbies' (whose best scores are kept under
 * `wordbies`), the Arena's (whose duels are kept under `arena`), or the id
 * itself for one that isn't a minigame (an id stored before a rename, say).
 */
export const modeName = (t: ModeCopy, id: string): string =>
  isMinigameId(id)
    ? t(`modes.${id}`)
    : id === WORDBIES_ID
      ? t("wordbies.title")
      : id === ARENA_ID
        ? t("arena.title")
        : id;
