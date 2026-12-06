/**
 * Unit tests for which band shows over the prompt after an outcome.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { en } from "../i18n/en.ts";
import type { DuelState } from "./duel.ts";
import { feedbackBandContent } from "./feedbackBandContent.ts";
import type { Outcome, Round } from "./types.ts";

/** The English text, as an app's translator would give it. */
const t = (
  key: "correct" | "comeback" | "wrong" | "tooSlow" | "timeUp" | "stageUp",
  values?: { stage: number },
) => en[key].replace("{stage}", String(values?.stage));

const outcome = (over: Partial<Outcome> = {}): Outcome => ({
  loser: "rival",
  reason: "correct",
  points: 10,
  stageCleared: false,
  comeback: false,
  gameOver: false,
  ...over,
});

const resolving = (
  over: Partial<Outcome> = {},
  round: Partial<Round> = {},
): Pick<DuelState, "phase" | "outcome" | "round" | "stage"> => ({
  phase: "resolving",
  outcome: outcome(over),
  round: round as Round,
  stage: 2,
});

const board = { board: {} } as Partial<Round>;

describe("feedbackBandContent", () => {
  it("shows nothing while playing", () => {
    assert.equal(
      feedbackBandContent(
        { ...resolving(), phase: "playing", outcome: null },
        t,
      ),
      null,
    );
  });

  it("shows CORRECT and the pack's correct word for a right answer", () => {
    assert.deepEqual(feedbackBandContent(resolving(), t), {
      tone: "right",
      label: "CORRECT",
      word: "correct",
    });
  });

  it("shows the answer for a wrong answer", () => {
    assert.deepEqual(feedbackBandContent(resolving({ reason: "wrong" }), t), {
      tone: "wrong",
      label: "THE ANSWER WAS",
      word: "reveal",
    });
  });

  it("says too slow and shows the answer when the fuse runs out", () => {
    assert.deepEqual(feedbackBandContent(resolving({ reason: "timeout" }), t), {
      tone: "wrong",
      label: "TOO SLOW · IT WAS",
      word: "reveal",
    });
  });

  it("shows the stage it leads to, not CORRECT, when a right answer clears a stage", () => {
    assert.deepEqual(
      feedbackBandContent(resolving({ stageCleared: true, comeback: true }), t),
      { tone: "stage", label: "STAGE 3", word: "stageClear" },
    );
  });

  it("shows COMEBACK for an item last missed, now right", () => {
    assert.deepEqual(feedbackBandContent(resolving({ comeback: true }), t), {
      tone: "right",
      label: "COMEBACK",
      word: "comeback",
    });
  });

  describe("Matching pairs", () => {
    it("shows no band for a pair on a board that goes on", () => {
      assert.equal(feedbackBandContent(resolving({}, board), t), null);
      assert.equal(
        feedbackBandContent(resolving({ reason: "wrong" }, board), t),
        null,
      );
    });

    it("shows TIME UP with no word when the board's fuse runs out", () => {
      assert.deepEqual(
        feedbackBandContent(resolving({ reason: "timeout" }, board), t),
        {
          tone: "wrong",
          label: "TIME UP",
          word: null,
        },
      );
    });

    it("shows the stage band when the board clears a stage", () => {
      assert.deepEqual(
        feedbackBandContent(resolving({ stageCleared: true }, board), t),
        {
          tone: "stage",
          label: "STAGE 3",
          word: "stageClear",
        },
      );
    });
  });
});
