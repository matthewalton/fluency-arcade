import { ARENA_ID, WORDBIES_ID } from "@fluency-arcade/core/config/game";
import {
  MINIGAME_PROMPT_KINDS,
  type MinigameId,
} from "@fluency-arcade/core/game/minigames/shared/ids";
import type { useTranslations } from "next-intl";

/**
 * next-intl's translator for every message (`useTranslations()` or
 * `getTranslations()`), for helpers that build interface text outside a
 * component.
 */
export type Translator = ReturnType<typeof useTranslations<never>>;

const isMinigameId = (id: string): id is MinigameId =>
  Object.hasOwn(MINIGAME_PROMPT_KINDS, id);

/**
 * A minigame's name by its id, Wordbies' (whose best scores are kept under
 * `wordbies`), the Arena's (whose duels are kept under `arena`), or the id
 * itself for one that isn't a minigame (an id stored before a rename, say).
 */
export const modeName = (t: Translator, id: string): string =>
  isMinigameId(id)
    ? t(`modes.${id}`)
    : id === WORDBIES_ID
      ? t("wordbies.title")
      : id === ARENA_ID
        ? t("arena.title")
        : id;
