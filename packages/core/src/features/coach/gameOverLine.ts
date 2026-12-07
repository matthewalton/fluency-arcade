import { langText } from "../../game/types.ts";
import { findItem } from "../../packs/index.ts";
import type { LanguagePack } from "../../packs/types.ts";
import { type CoachPart, withNote, withWord, WORD_SLOT } from "./coachParts.ts";
import type { GameOverTip } from "./gameOverTip.ts";

/** The game over tips' interface text: an app's translator, which reads these keys. */
type GameOverCopy = (
  key: `coach.${
    | "overBest"
    | "overBestShort"
    | "overDaily"
    | "overMissedAgain"
    | "overMissed"
    | "overGuestMissed"
    | "overGeneral"
    | "guest"}`,
  values?: Record<string, string | number>,
) => string;

/** What Stik says at game over: the tip (with its game), the pose Stik takes and the text. */
export type GameOverLine = {
  tip: GameOverTip & { game: number };
  pose: "cheer" | "shrug" | "idle" | "wave";
  text: readonly CoachPart[];
};

/**
 * What Stik says for a game over tip; `game` makes each game's tip play in,
 * and `note` is the word note of the word it names (null for none).
 */
export function lineFor(
  tip: GameOverTip,
  pack: LanguagePack,
  game: number,
  note: string | null,
  t: GameOverCopy,
): GameOverLine {
  const said = (
    pose: GameOverLine["pose"],
    text: GameOverLine["text"],
  ): GameOverLine => ({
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
