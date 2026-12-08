import type { FocusKind } from "@fluency-arcade/core/features/wordbook/weakSpot";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";

import type { PracticeKind } from "@/features/study/practiceLink";
import type { Translator } from "@/i18n/translator";

/** A prompt kind as players see it: "Korean to English", "Gap sentences". */
export function focusKindName(
  kind: FocusKind,
  pack: LanguagePack,
  t: Translator,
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

/** The practice duel a prompt kind is practised in: Word Strike that way, Gap Guard or Matching pairs. */
export const focusPractice = (kind: FocusKind): PracticeKind =>
  kind === "matching" ? "matching-pairs" : kind;
