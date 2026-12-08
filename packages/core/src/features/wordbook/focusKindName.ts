import type { LanguagePack } from "../../packs/types.ts";
import type { FocusKind } from "./weakSpot.ts";

/** A focus kind's interface text: an app's translator (next-intl's on the web, use-intl's in the mobile app), which reads these keys. */
type FocusCopy = (
  key: "practice.directionWay" | `wordbook.focus.kinds.${"gap" | "matching"}`,
  values?: Record<string, string>,
) => string;

/** A prompt kind as players see it: "Korean to English", "Gap sentences". */
export function focusKindName(
  kind: FocusKind,
  pack: Pick<LanguagePack, "meta">,
  t: FocusCopy,
): string {
  const { base, target } = pack.meta;

  switch (kind) {
    case "toBase":
      return t("practice.directionWay", { from: target.name, to: base.name });
    case "toTarget":
      return t("practice.directionWay", { from: base.name, to: target.name });
    case "gap":
    case "matching":
      return t(`wordbook.focus.kinds.${kind}`);
  }
}

/** The practice duel a focus kind is practised in: Word Strike that way, Gap Guard, or Matching pairs. */
export const focusPractice = (
  kind: FocusKind,
): Exclude<FocusKind, "matching"> | "matching-pairs" =>
  kind === "matching" ? "matching-pairs" : kind;
