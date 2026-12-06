/**
 * Unit tests for Stik's weekly summary on the Wordbook: what the week's
 * stats say (most missed, most improved, the streak) and the sentence Stik
 * speaks from them.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { LangText } from "@fluency-arcade/core/game/types";
import { en, type InterfaceText } from "@fluency-arcade/core/i18n/en";
import { createTranslator } from "next-intl";

import {
  type WeekItem,
  weekLine,
  type WeekStats,
  type WeekTip,
  weekTip,
} from "./weekSummary.ts";

const messages: InterfaceText = en;
const t = createTranslator({ locale: "en", messages });

const TODAY = "2026-12-03";

/** An item answered this week and the week before, nothing missed. */
const item = (itemId: string, fields: Partial<WeekItem> = {}): WeekItem => ({
  itemId,
  missed: 0,
  missedBefore: 0,
  lastMissedAt: null,
  lastRightAt: null,
  ...fields,
});

const stats = (fields: Partial<WeekStats> = {}): WeekStats => ({
  played: true,
  items: [],
  streak: null,
  ...fields,
});

describe("weekTip", () => {
  it("welcomes an account with no rounds yet in this pack", () => {
    assert.deepEqual(weekTip(stats({ played: false }), TODAY), {
      kind: "welcome",
    });
  });

  it("names the item missed most this week, a tie going to the latest miss", () => {
    const tip = weekTip(
      stats({
        items: [
          item("a", { missed: 3, lastMissedAt: 100 }),
          item("b", { missed: 3, lastMissedAt: 200 }),
          item("c", { missed: 1, lastMissedAt: 300 }),
        ],
      }),
      TODAY,
    );

    assert.equal(tip.kind === "week" && tip.missed, "b");
  });

  it("has no most missed in a week with no misses", () => {
    const tip = weekTip(
      stats({ items: [item("a", { lastRightAt: 100 })] }),
      TODAY,
    );

    assert.deepEqual(tip, {
      kind: "week",
      playedThisWeek: true,
      missed: null,
      improved: null,
      streak: null,
    });
  });

  it("knows a week with no rounds in it", () => {
    const tip = weekTip(
      stats({ items: [item("a", { missedBefore: 2 })] }),
      TODAY,
    );

    assert.equal(tip.kind === "week" && tip.playedThisWeek, false);
  });

  describe("most improved", () => {
    const improved = (items: WeekItem[]) => {
      const tip = weekTip(stats({ items }), TODAY);

      return tip.kind === "week" ? tip.improved : undefined;
    };

    it("is the biggest drop in misses from the week before", () => {
      assert.equal(
        improved([
          item("a", { missedBefore: 3, missed: 1, lastRightAt: 100 }),
          item("b", { missedBefore: 4, lastRightAt: 100 }),
          item("c", { missedBefore: 2, lastRightAt: 100 }),
        ]),
        "b",
      );
    });

    it("breaks a tie by the more recent right answer", () => {
      assert.equal(
        improved([
          item("a", { missedBefore: 2, lastRightAt: 300 }),
          item("b", { missedBefore: 2, lastRightAt: 100 }),
        ]),
        "a",
      );
    });

    it("needs a right answer this week", () => {
      assert.equal(improved([item("a", { missedBefore: 5 })]), null);
    });

    it("needs fewer misses than the week before", () => {
      assert.equal(
        improved([item("a", { missedBefore: 2, missed: 2, lastRightAt: 1 })]),
        null,
      );
    });

    it("is never the week's most missed item", () => {
      assert.equal(
        improved([
          item("a", {
            missedBefore: 9,
            missed: 3,
            lastMissedAt: 50,
            lastRightAt: 100,
          }),
          item("b", { missedBefore: 1, lastRightAt: 100 }),
        ]),
        "b",
      );
    });
  });

  describe("streak", () => {
    const streak = (lastDay: string, current: number) => {
      const tip = weekTip(stats({ streak: { lastDay, current } }), TODAY);

      return tip.kind === "week" ? tip.streak : undefined;
    };

    it("counts a streak done today or yesterday", () => {
      assert.equal(streak(TODAY, 5), 5);
      assert.equal(streak("2026-12-02", 4), 4);
    });

    it("drops a streak that has already ended", () => {
      assert.equal(streak("2026-12-01", 4), null);
    });
  });
});

describe("weekLine", () => {
  const word = (id: string): LangText | null =>
    id === "gone" ? null : { text: id.toUpperCase(), lang: "xx", dir: "ltr" };
  const week = (fields: Partial<Extract<WeekTip, { kind: "week" }>>) =>
    ({
      kind: "week",
      playedThisWeek: true,
      missed: null,
      improved: null,
      streak: null,
      ...fields,
    }) as const;
  /** The line as the player reads it, with each pack word in brackets. */
  const said = (tip: WeekTip) =>
    weekLine(tip, word, t)
      .map((p) => (typeof p === "string" ? p : `[${p.text}]`))
      .join("");

  it("says every part: most missed, most improved and the streak", () => {
    assert.equal(
      said(week({ missed: "a", improved: "b", streak: 5 })),
      "This week [A] tripped you up most, but you've got [B] down. 5 days on your streak!",
    );
  });

  it("tags the pack words with their language", () => {
    const parts = weekLine(week({ missed: "a" }), word, t);

    assert.ok(parts.some((p) => typeof p !== "string" && p.lang === "xx"));
  });

  it("marks the most improved word as one the player has got down", () => {
    const words = weekLine(
      week({ missed: "a", improved: "b" }),
      word,
      t,
    ).filter((p) => typeof p !== "string");

    assert.deepEqual(
      words.map((p) => [p.text, p.good ?? false]),
      [
        ["A", false],
        ["B", true],
      ],
    );
  });

  it("leaves out the most improved word when there is none", () => {
    assert.equal(
      said(week({ missed: "a", streak: 2 })),
      "This week [A] tripped you up most. 2 days on your streak!",
    );
  });

  it("praises a week with no misses", () => {
    assert.equal(
      said(week({ improved: "b" })),
      "No misses this week, and you've got [B] down.",
    );
    assert.equal(said(week({})), "No misses this week: nice work!");
  });

  it("leaves out the streak when there is none, and says a one-day one", () => {
    assert.equal(
      said(week({ missed: "a" })),
      "This week [A] tripped you up most.",
    );
    assert.equal(
      said(week({ missed: "a", streak: 1 })),
      "This week [A] tripped you up most. Day 1 of your streak!",
    );
  });

  it("says a week with no rounds yet", () => {
    assert.equal(
      said(week({ playedThisWeek: false })),
      "No rounds yet this week, so let's play!",
    );
  });

  it("drops a word the pack can't find, without calling the week clean", () => {
    assert.equal(
      said(week({ missed: "gone", improved: "b" })),
      "This week you've got [B] down.",
    );
    assert.equal(
      said(week({ missed: "a", improved: "gone", streak: 3 })),
      "This week [A] tripped you up most. 3 days on your streak!",
    );
  });

  it("welcomes an account with no stats yet", () => {
    assert.equal(
      said({ kind: "welcome" }),
      "Play a duel and I'll start your stats.",
    );
  });
});
