// Relative imports, so `node --test` can load it (hubCoachLine.test.mts).
import { type LangText, langText } from "../../game/types.ts";
import type { Strings } from "../../i18n/en.ts";
import { fill } from "../../i18n/fill.ts";
import { findItem } from "../../packs/index.ts";
import type { LanguagePack, PackShell } from "../../packs/types.ts";
import type { CoachLine } from "../coach/CoachBubble.tsx";
import { type CoachTip, withNote, withWord } from "../coach/coachTip.ts";

/**
 * A tip's pack word by its item id: the target word, or undefined once the
 * pack no longer has the item. Null while the pack's words haven't loaded.
 */
type WordOf = ((itemId: string) => LangText | undefined) | null;

/**
 * Stands in for the pack word while the pack's words load: about a short
 * word's width. The coach lays it out unseen, so the strip is reserved at
 * about the tip's height before the word is there.
 */
const STAND_IN = "\u00a0".repeat(10);

/**
 * A tip that names a pack word: its copy with the word in it (in player ink
 * when `good`), and the word's note after it. Null while the pack's words
 * haven't loaded; a nudge if the item is gone (ids never go away, ADR 0007).
 */
function wordLine(
  tip: CoachTip & { itemId: string; note: string | null },
  wordOf: WordOf,
  line: Omit<CoachLine, "text">,
  copy: string,
  strings: Strings,
  good = false,
): CoachLine | null {
  if (!wordOf) {
    return null;
  }

  const found = wordOf(tip.itemId);

  if (!found) {
    return lineWith({ kind: "nudge" }, null, null, strings);
  }

  const word = { ...found, good };

  return { ...line, text: withNote(withWord(copy, word), tip.note) };
}

/**
 * What Stik says for a hub tip. Null while the tip names a pack word (or the
 * pack's language) and the pack hasn't loaded.
 */
export const lineFor = (
  tip: CoachTip,
  pack: LanguagePack | null,
  strings: Strings,
): CoachLine | null =>
  lineWith(
    tip,
    pack &&
      ((itemId) => {
        const item = findItem(pack, itemId);

        return item && langText(pack.meta.target, item.target);
      }),
    pack?.meta.target.name ?? null,
    strings,
  );

/**
 * The tip as it will read once the pack's words load, with a stand-in for its
 * word, to size the coach until then.
 */
export const reserveFor = (tip: CoachTip, shell: PackShell, strings: Strings) =>
  lineWith(
    tip,
    () => langText(shell.meta.target, STAND_IN),
    shell.meta.target.name,
    strings,
  );

/** A hub tip's line, with its word and language name from these; null while either is. */
function lineWith(
  tip: CoachTip,
  wordOf: WordOf,
  language: string | null,
  strings: Strings,
): CoachLine | null {
  const s = strings.coach;

  switch (tip.kind) {
    case "guest":
      return { tip, pose: "wave", text: [s.guest] };
    case "welcome":
      return { tip, pose: "wave", text: [s.welcome] };
    case "missed":
      return wordLine(
        tip,
        wordOf,
        { tip, pose: "shrug" },
        fill(tip.count === 1 ? s.missedOnce : s.missed, { n: tip.count }),
        strings,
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
        wordOf,
        { tip, pose: "cheer" },
        tip.count === 1 ? s.gotDownOne : fill(s.gotDown, { n: tip.count }),
        strings,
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
      return language
        ? {
            tip,
            pose: "idle",
            text: [
              fill(
                tip.weaker === "toTarget" ? s.weakerToTarget : s.weakerToBase,
                { language },
              ),
            ],
          }
        : null;
    case "slow":
      return wordLine(
        tip,
        wordOf,
        { tip, pose: "idle" },
        fill(s.slow, { n: tip.seconds }),
        strings,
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
