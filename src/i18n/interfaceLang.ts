type InterfaceLangInfo = {
  dir: "ltr" | "rtl";
  wordBreak?: "keep-all";
};

/**
 * The **interface language** is the chosen pack's base language (ADR 0001):
 * the interface text, `<html lang>` and date formats follow it. Each language
 * with an interface text set is listed here with its text direction and,
 * where lines must not wrap inside a word, its word break; each has a
 * messages file loaded in `request.ts`.
 */
const INTERFACE_LANGS = {
  en: { dir: "ltr" },
  ko: { dir: "ltr", wordBreak: "keep-all" },
} as const satisfies Record<string, InterfaceLangInfo>;

export type InterfaceLang = keyof typeof INTERFACE_LANGS;

/** The interface before a pack is chosen, and on pages outside a pack (privacy, terms, `/learn`, error pages). */
export const DEFAULT_INTERFACE_LANG: InterfaceLang = "en";

/** Whether a language (BCP-47 code) has an interface text set. */
export const hasInterfaceText = (code: string): code is InterfaceLang =>
  Object.hasOwn(INTERFACE_LANGS, code);

/** Every interface language, in the order the I SPEAK dialog offers them as player languages. */
export const INTERFACE_LANG_IDS: InterfaceLang[] =
  Object.keys(INTERFACE_LANGS).filter(hasInterfaceText);

/** The interface language for a chosen pack's base language; the default before a pack is chosen. */
export const interfaceLangFor = (base: string | null): InterfaceLang =>
  base != null && hasInterfaceText(base) ? base : DEFAULT_INTERFACE_LANG;

/** An interface language's name in its own words ("English", "한국어"), from `Intl`. */
export const ownLanguageName = (lang: InterfaceLang): string =>
  new Intl.DisplayNames([lang], { type: "language" }).of(lang) ?? lang;

/** The text direction of an interface language. */
export const interfaceDir = (lang: InterfaceLang) => INTERFACE_LANGS[lang].dir;

/** How the interface text's lines break: Korean keeps its words whole. */
export const interfaceWordBreak = (lang: InterfaceLang) => {
  const info: InterfaceLangInfo = INTERFACE_LANGS[lang];

  return info.wordBreak ?? "normal";
};

/** The packs whose base language has interface text; the rest stay hidden until it is translated. */
export const withInterfaceText = <T extends { base: { code: string } }>(
  packs: T[],
): T[] => packs.filter((p) => hasInterfaceText(p.base.code));

/**
 * The time zone next-intl is told, the same on the server and the client.
 * Its date formatting goes unused: dates follow the player's own calendar
 * through `Intl` in `src/lib/dates.ts`.
 */
export const INTL_TIME_ZONE = "UTC";
