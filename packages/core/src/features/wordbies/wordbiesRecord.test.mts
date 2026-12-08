/**
 * Unit tests for what a Wordbies run sends to word history and lists as GOT
 * THROUGH and KNOCKED OUT, and for the sounds it plays.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { RULES, WORDBIES } from "../../config/game.ts";
import type { Round } from "../../game/types.ts";
import {
  initialWordbies,
  type WordbiesAction,
  wordbiesReducer,
  type WordbiesState,
} from "./wordbies.ts";
import {
  gotThrough,
  knockedOut,
  wordbiesOffersBest,
  wordbiesRecord,
} from "./wordbiesRecord.ts";
import { wordbiesSounds } from "./wordbiesSounds.ts";

const round = (id: string): Round => ({
  itemId: id,
  promptId: id,
  promptKind: "toBase",
  tier: 1,
  prompt: { text: id, lang: "ko", dir: "ltr" },
  accepted: [`${id}!`],
  reveal: { text: `${id}!`, lang: "en", dir: "ltr" },
  answerLang: { code: "en", dir: "ltr", script: "latin", name: "English" },
});

const play = (...actions: WordbiesAction[]): WordbiesState =>
  actions.reduce(wordbiesReducer, initialWordbies());

/** Started at 1 000 ms: a knockout of "moon" and "night" reaching Stik. */
const run = play(
  { type: "start", at: 1_000 },
  { type: "spawn", round: round("night"), at: 1_000 },
  { type: "spawn", round: round("moon"), at: 2_000 },
  { type: "answer", hit: 2, given: "moon!", at: 4_500 },
  { type: "clock", at: 15_000 },
);

describe("wordbiesRecord", () => {
  const record = wordbiesRecord("id-1", "ko-en", "toBase", run, 20_000);

  it("is a solo Word Strike duel in the run's direction, keeping no score of its own", () => {
    assert.equal(record.minigameId, "word-strike");
    assert.equal(record.direction, "toBase");
    assert.equal(record.mode, "solo");
    assert.equal(record.score, 0);
    assert.equal(record.durationMs, 19_000);
  });

  it("keeps a knockout as right and a Wordbie that reached Stik as too slow", () => {
    assert.deepEqual(
      record.rounds.map((r) => [
        r.itemId,
        r.promptKind,
        r.outcome,
        r.given,
        r.answerMs,
        r.atMs,
      ]),
      [
        ["moon", "toBase", "correct", "moon!", 2_500, 3_500],
        ["night", "toBase", "timeout", null, null, 14_000],
      ],
    );
  });
});

describe("gotThrough", () => {
  it("lists the words that reached Stik, in the order they did", () => {
    assert.deepEqual(
      gotThrough(run).map((m) => m.round.itemId),
      ["night"],
    );
  });
});

describe("knockedOut", () => {
  it("lists the words the player knocked out, in the order they did", () => {
    const more = wordbiesReducer(run, {
      type: "spawn",
      round: round("grave"),
      at: 15_000,
    });
    const both = wordbiesReducer(more, {
      type: "answer",
      hit: 3,
      given: "grave!",
      at: 16_000,
    });

    assert.deepEqual(
      knockedOut(both).map((r) => r.round.itemId),
      ["moon", "grave"],
    );
  });
});

describe("wordbiesSounds", () => {
  const playing = play({ type: "start", at: 0 });

  it("counts down 3, 2, 1, then GO", () => {
    const counting = wordbiesReducer(initialWordbies(), { type: "countdown" });

    assert.deepEqual(wordbiesSounds(initialWordbies(), counting), ["count"]);
    assert.deepEqual(
      wordbiesSounds({ ...counting, count: 1 }, { ...counting, count: 0 }),
      ["go"],
    );
  });

  it("plays the right answer on a knockout and the heart break when one reaches Stik", () => {
    assert.deepEqual(wordbiesSounds(playing, { ...playing, score: 1 }), [
      "right",
    ]);
    assert.deepEqual(wordbiesSounds(playing, { ...playing, hurtKey: 1 }), [
      "heartBreak",
    ]);
  });

  it("plays stage clear as the next wave's band shows", () => {
    assert.deepEqual(wordbiesSounds(playing, { ...playing, wave: 2 }), [
      "stageClear",
    ]);
  });

  it("wins at game over on a new best, and loses otherwise", () => {
    const over = { ...playing, phase: "gameOver" as const, hearts: 0 };

    assert.deepEqual(wordbiesSounds(playing, { ...over, newBest: true }), [
      "win",
    ]);
    assert.deepEqual(wordbiesSounds(playing, over), ["lose"]);
  });

  it("plays nothing on a first view or when nothing changed", () => {
    assert.deepEqual(wordbiesSounds(null, playing), []);
    assert.deepEqual(wordbiesSounds(playing, playing), []);
  });

  it("stays quiet as play again resets the run", () => {
    const over = {
      ...playing,
      phase: "gameOver" as const,
      wave: 3,
      score: 9,
      hearts: 0,
      hurtKey: WORDBIES.hearts,
    };
    const again = wordbiesReducer(over, { type: "countdown" });

    assert.equal(again.count, RULES.countdownFrom);
    assert.deepEqual(wordbiesSounds(over, again), ["count"]);
  });
});

describe("wordbiesOffersBest", () => {
  const over = (best: number | null, score: number): WordbiesState => ({
    ...initialWordbies(best),
    phase: "gameOver",
    score,
    best: best != null && score > best ? score : best,
    newBest: best != null && score > best,
  });

  it("offers a finished run's new best", () => {
    assert.equal(wordbiesOffersBest(over(3, 5)), true);
  });

  it("offers any score while the account's best is unknown", () => {
    assert.equal(wordbiesOffersBest(over(null, 4)), true);
  });

  it("offers no score that isn't a new best, and no score of 0", () => {
    assert.equal(wordbiesOffersBest(over(5, 4)), false);
    assert.equal(wordbiesOffersBest(over(null, 0)), false);
  });

  it("offers nothing for a run left before game over", () => {
    assert.equal(
      wordbiesOffersBest({
        ...initialWordbies(null),
        phase: "playing",
        score: 6,
      }),
      false,
    );
  });
});
