import { langText } from "@/game/types";
import { fill, strings } from "@/i18n/strings";
import type { CoachTip } from "@/lib/coachTip";
import { findItem } from "@/packs";
import type { LanguagePack } from "@/packs/types";

import { type CoachLine, withNote, withWord } from "./CoachBubble";

const s = strings.coach;

/**
 * A tip that names a pack word: its copy with the word in it (in player ink
 * when `good`), and the word's note after it. Null while the pack's words
 * haven't loaded; a nudge if the item is gone (ids never go away, ADR 0007).
 */
function wordLine(
  tip: CoachTip & { itemId: string; note: string | null },
  pack: LanguagePack | null,
  line: Omit<CoachLine, "text">,
  copy: string,
  good = false,
): CoachLine | null {
  if (!pack) {
    return null;
  }

  const item = findItem(pack, tip.itemId);

  if (!item) {
    return lineFor({ kind: "nudge" }, pack);
  }

  const word = { ...langText(pack.meta.target, item.target), good };

  return { ...line, text: withNote(withWord(copy, word), tip.note) };
}

/**
 * What Stik says for a hub tip. Null while the tip names a pack word (or the
 * pack's language) and the pack hasn't loaded.
 */
export function lineFor(
  tip: CoachTip,
  pack: LanguagePack | null,
): CoachLine | null {
  switch (tip.kind) {
    case "guest":
      return { tip, pose: "wave", text: [s.guest] };
    case "welcome":
      return { tip, pose: "wave", text: [s.welcome] };
    case "missed":
      return wordLine(
        tip,
        pack,
        { tip, pose: "shrug" },
        fill(tip.count === 1 ? s.missedOnce : s.missed, { n: tip.count }),
      );
    case "streak":
      return {
        tip,
        pose: "cheer",
        text: [tip.days === 1 ? s.streakOne : fill(s.streak, { n: tip.days })],
      };
    case "gotDown":
      return wordLine(
        tip,
        pack,
        { tip, pose: "cheer" },
        tip.count === 1 ? s.gotDownOne : fill(s.gotDown, { n: tip.count }),
        true,
      );
    case "untried":
      return {
        tip,
        pose: "wave",
        text: [
          fill(s.untried, {
            game: strings.modes[tip.minigameId] ?? tip.minigameId,
          }),
        ],
      };
    case "direction":
      return pack
        ? {
            tip,
            pose: "idle",
            text: [
              fill(
                tip.weaker === "toTarget" ? s.weakerToTarget : s.weakerToBase,
                { language: pack.meta.target.name },
              ),
            ],
          }
        : null;
    case "slow":
      return wordLine(
        tip,
        pack,
        { tip, pose: "idle" },
        fill(s.slow, { n: tip.seconds }),
      );
    case "best":
      return {
        tip,
        pose: "cheer",
        text: [
          fill(s.best, {
            game: strings.modes[tip.minigameId] ?? tip.minigameId,
            n: tip.score,
          }),
        ],
      };
    case "nudge":
      return { tip, pose: "idle", text: [s.nudge] };
  }
}
