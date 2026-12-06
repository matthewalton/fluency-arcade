import { langText } from "@fluency-arcade/core/game/types";
import { findItem } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";

import { withNote, withWord, WORD_SLOT } from "@/features/coach/coachTip";
import type { GameOverTip } from "@/features/coach/gameOverTip";
import type { Translator } from "@/i18n/translator";

import type { CoachLine } from "./CoachBubble";

/**
 * What Stik says for a game over tip; `game` makes each game's tip play in,
 * and `note` is the word note of the word it names (null for none).
 */
export function lineFor(
  tip: GameOverTip,
  pack: LanguagePack,
  game: number,
  note: string | null,
  t: Translator,
): CoachLine<GameOverTip & { game: number }> {
  const said = (pose: CoachLine["pose"], text: CoachLine["text"]) => ({
    tip: { ...tip, game },
    pose,
    text,
  });

  switch (tip.kind) {
    case "best":
      return said("cheer", [
        tip.run > 1
          ? t("coach.overBest", { n: tip.run })
          : t("coach.overBestShort"),
      ]);
    case "daily":
      return said("cheer", [
        t("coach.overDaily", {
          right: tip.right,
          total: tip.total,
          n: tip.streak,
        }),
      ]);
    case "missedAgain":
    case "missed":

    case "guestMissed": {
      const item = findItem(pack, tip.itemId);
      const copy = {
        missedAgain: t("coach.overMissedAgain", WORD_SLOT),
        missed: t("coach.overMissed", WORD_SLOT),
        guestMissed: t("coach.overGuestMissed", WORD_SLOT),
      }[tip.kind];

      // Item ids never go away (ADR 0007); if one did, Stik says the general tip.
      if (!item) {
        return lineFor(
          { kind: tip.kind === "guestMissed" ? "guest" : "general" },
          pack,
          game,
          null,
          t,
        );
      }

      return said(
        "shrug",
        withNote(withWord(copy, langText(pack.meta.target, item.target)), note),
      );
    }

    case "general":
      return said("idle", [t("coach.overGeneral")]);
    case "guest":
      return said("wave", [t("coach.guest")]);
  }
}
