import { type ModeCopy, modeName } from "../../game/modeName.ts";
import type { Direction } from "../../game/types.ts";

/** A BY GAME row's interface text: an app's translator, which reads these keys. */
type WayCopy = ModeCopy &
  ((
    key: "wordbook.toLanguage" | "wordbook.gameWay",
    values: Record<string, string>,
  ) => string);

/** The pack's two languages, by name. */
type PackLanguages = {
  target: { name: string };
  base: { name: string };
};

/** A game with its direction when its duel has one, "Word Strike to Korean"; the direction by the language it is answered in. */
export const gameWayText = (
  t: WayCopy,
  meta: PackLanguages,
  way: { minigame: string; direction: Direction | null },
): string =>
  way.direction
    ? t("wordbook.gameWay", {
        game: modeName(t, way.minigame),
        direction: t("wordbook.toLanguage", {
          language: (way.direction === "toBase" ? meta.base : meta.target).name,
        }),
      })
    : modeName(t, way.minigame);
