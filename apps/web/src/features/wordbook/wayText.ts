import type { Direction } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";

import { modeName, type Translator } from "@/i18n/translator";

/** A direction by the language it is answered in, "to English". */
export const directionText = (
  t: Translator,
  pack: LanguagePack,
  direction: Direction,
): string =>
  t("wordbook.toLanguage", {
    language: (direction === "toBase" ? pack.meta.base : pack.meta.target).name,
  });

/** A game with its direction when its duel has one, "Word Strike to Korean". */
export const gameWayText = (
  t: Translator,
  pack: LanguagePack,
  way: { minigame: string; direction: Direction | null },
): string =>
  way.direction
    ? t("wordbook.gameWay", {
        game: modeName(t, way.minigame),
        direction: directionText(t, pack, way.direction),
      })
    : modeName(t, way.minigame);
