import { en, type InterfaceText } from "@fluency-arcade/core/i18n/en";
import { createTranslator } from "next-intl";

const messages: InterfaceText = en;

/** The interface text with its values filled in, as the page shows it, so a copy change can't break a test. */
export const t = createTranslator({ locale: "en", messages });

/** Text matched literally inside a RegExp. */
export const escapeRegExp = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
