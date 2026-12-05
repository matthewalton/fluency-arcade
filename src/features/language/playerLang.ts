import {
  DEFAULT_INTERFACE_LANG,
  hasInterfaceText,
  type InterfaceLang,
} from "../../i18n/interfaceLang.ts";
import { getPackShell } from "../../packs/index.ts";

/**
 * The languages an `Accept-Language` header names, highest-ranked first
 * (equal ranks keep the browser's order), by their primary subtag in lower
 * case. Hand-written: no installed library parses the header, and the app
 * only needs the ranking, not full locale matching.
 */
function rankedLanguages(header: string): string[] {
  return header
    .split(",")
    .map((part, i) => {
      const [tag = "", ...params] = part.trim().split(";");
      const q = params
        .map((p) => /^\s*q=([\d.]+)\s*$/.exec(p)?.[1])
        .find((v) => v != null);

      return {
        code: tag.split("-")[0]?.toLowerCase() ?? "",
        q: q == null ? 1 : Number(q),
        i,
      };
    })
    .filter((l) => l.q > 0)
    .sort((a, b) => b.q - a.q || a.i - b.i)
    .map((l) => l.code);
}

/**
 * The **player language**: the account's saved one if set, else the
 * highest-ranked language in the browser's `Accept-Language` that has
 * interface text, else the default interface language (no header, as from a
 * crawler, or only languages without interface text).
 */
export function playerLangOf(
  saved: string | null,
  acceptLanguage: string | null,
): InterfaceLang {
  if (saved != null && hasInterfaceText(saved)) {
    return saved;
  }

  return (
    rankedLanguages(acceptLanguage ?? "").find(hasInterfaceText) ??
    DEFAULT_INTERFACE_LANG
  );
}

/** Whether the chosen pack is taught from the player language; false before one is chosen. */
export const fitsPlayerLang = (
  packId: string | null,
  playerLang: InterfaceLang,
): boolean =>
  packId != null && getPackShell(packId).meta.base.code === playerLang;
