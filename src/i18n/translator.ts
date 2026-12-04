import type { useTranslations } from "next-intl";

import type { InterfaceText } from "./en";

/**
 * next-intl's translator for every message (`useTranslations()` or
 * `getTranslations()`), for helpers that build interface text outside a
 * component.
 */
export type Translator = ReturnType<typeof useTranslations<never>>;

/** A minigame's name by its id, or the id itself for one with no name (an id stored before a rename, say). */
export const modeName = (t: Translator, id: string): string =>
  t.has(`modes.${id}`) ? t(`modes.${id}`) : id;

/** A minigame's key in `minigameInfo`, which has an entry for every minigame id. */
export const infoId = (minigame: { id: string }) =>
  minigame.id as keyof InterfaceText["minigameInfo"];
