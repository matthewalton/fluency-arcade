import { getTranslations } from "next-intl/server";

import { DEFAULT_INTERFACE_LANG } from "./interfaceLang";

/**
 * The translator for the static shell (page titles) and for pages outside a
 * pack: the default interface language, asked for by name so no cookie is
 * read and the page stays static.
 */
export const getShellTranslations = () =>
  getTranslations({ locale: DEFAULT_INTERFACE_LANG });
