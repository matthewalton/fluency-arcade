/**
 * The **interface language**: English, the only one for now (ADR 0023). Every
 * course is learned from English, so the interface text, `<html lang>` and
 * date formats are English on every page.
 */
export type InterfaceLang = "en";

export const DEFAULT_INTERFACE_LANG: InterfaceLang = "en";

/** The interface text's direction. */
export const INTERFACE_DIR = "ltr";

/**
 * The time zone next-intl is told, the same on the server and the client.
 * Its date formatting goes unused: dates follow the player's own calendar
 * through `Intl` in `src/lib/dates.ts`.
 */
export const INTL_TIME_ZONE = "UTC";
