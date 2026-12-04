import { en, type Strings } from "./en.ts";
import { DEFAULT_INTERFACE_LANG, type InterfaceLang } from "./interfaceLang.ts";

/** Every interface language's text set; adding a language to `interfaceLang.ts` fails here until its set is added. */
const SETS: Record<InterfaceLang, Strings> = { en };

/** The interface text for an interface language. */
export const stringsFor = (lang: InterfaceLang): Strings => SETS[lang];

/** The text of the static shell (page titles, fallbacks) and of pages outside a pack: the default interface language. */
export const defaultStrings = stringsFor(DEFAULT_INTERFACE_LANG);
