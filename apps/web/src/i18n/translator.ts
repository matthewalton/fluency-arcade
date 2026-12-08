import type { useTranslations } from "next-intl";

/**
 * next-intl's translator for every message (`useTranslations()` or
 * `getTranslations()`), for helpers that build interface text outside a
 * component.
 */
export type Translator = ReturnType<typeof useTranslations<never>>;
