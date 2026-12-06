import { getRequestConfig } from "next-intl/server";

import { en } from "./en";
import { DEFAULT_INTERFACE_LANG, INTL_TIME_ZONE } from "./interfaceLang";

/** next-intl's request config: the English interface text on every page (ADR 0023). */
export default getRequestConfig(() => ({
  locale: DEFAULT_INTERFACE_LANG,
  messages: en,
  timeZone: INTL_TIME_ZONE,
}));
