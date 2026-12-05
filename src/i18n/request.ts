import { getRequestConfig } from "next-intl/server";

import {
  interfaceLangOf,
  readChosenPack,
} from "@/features/language/server/chosenPack";

import type { InterfaceText } from "./en";
import { type InterfaceLang, INTL_TIME_ZONE } from "./interfaceLang";

/** Each interface language's messages, loaded only when that language is shown. */
const MESSAGES: Record<InterfaceLang, () => Promise<InterfaceText>> = {
  en: async () => (await import("./en")).en,
  ko: async () => (await import("./ko")).ko,
};

/**
 * next-intl's request config. The interface language is the chosen pack's
 * base language, read from the `wd-pack` cookie (ADR 0001), so only a page's
 * Suspense hole may ask for it. The static shell and pages outside a pack ask
 * for the default language by name (`getTranslations({ locale })`), which
 * reads no cookie and keeps them static.
 */
export default getRequestConfig(async ({ locale }) => {
  const lang = locale ?? interfaceLangOf(await readChosenPack());

  return {
    locale: lang,
    messages: await MESSAGES[lang](),
    timeZone: INTL_TIME_ZONE,
  };
});
