/**
 * Unit tests for a Wordbies run's steps in the app: the run clock's beat
 * (arrivals and Wordbies setting off), answers, and a pause, on made-up
 * words under the Spanish pack's matching.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { WORDBIES } from "@fluency-arcade/core/config/game";
import {
  initialWordbies,
  type WordbiesAction,
  wordbiesReducer,
  type WordbiesState,
} from "@fluency-arcade/core/features/wordbies/wordbies";
import { wordStrikeRules } from "@fluency-arcade/core/game/minigames/word-strike/wordStrikeRounds";
import type { RoundDraw } from "@fluency-arcade/core/game/types";
import { MISSED_EVERY } from "@fluency-arcade/core/lib/random";
import { loadPack } from "@fluency-arcade/core/packs/index";
import type { LanguagePack, WordItem } from "@fluency-arcade/core/packs/types";

import { answerAction, beatActions, wordbiesDraw } from "./wordbiesRun.ts";

const word = (target: string, base: string[]): WordItem => ({
  kind: "word",
  id: target,
  tier: 1,
  target,
  base,
});

const pack: LanguagePack = {
  ...(await loadPack("es-en")),
  words: [
    word("la luna", ["moon"]),
    word("la noche", ["night"]),
    word("el sol", ["sun"]),
    word("el mar", ["sea"]),
  ],
};

const newDraw = () =>
  wordStrikeRules.startDraw(pack, {
    direction: "toBase",
    difficulty: "easy",
  });

const play = (state: WordbiesState, ...actions: WordbiesAction[]) =>
  actions.reduce(wordbiesReducer, state);

/** A run just past GO at 0, as the countdown leaves it. */
const started = () =>
  play(initialWordbies(null), { type: "countdown" }, { type: "start", at: 0 });

/** The run after one beat of the clock at `at`. */
const beat = (state: WordbiesState, at: number, draw = newDraw()) =>
  play(state, ...beatActions(state, at, pack, draw));

describe("beatActions", () => {
  it("sends the first Wordbie off at GO, then waits a spawn gap for the next", () => {
    const draw = newDraw();
    const first = beat(started(), 0, draw);

    assert.equal(first.walking.length, 1);
    assert.equal(beat(first, 1_000, draw).walking.length, 1);
    assert.equal(beat(first, WORDBIES.spawnGapMs, draw).walking.length, 2);
  });

  it("sends none before GO, while there is no draw", () => {
    const counting = play(initialWordbies(null), { type: "countdown" });

    assert.deepEqual(beatActions(counting, 0, pack, null), [
      { type: "clock", at: 0 },
    ]);
  });

  it("lets a Wordbie whose walk is over reach Stik and take a heart", () => {
    const draw = newDraw();
    const walking = beat(started(), 0, draw);
    const arrived = beat(walking, WORDBIES.walkMs, draw);

    assert.equal(arrived.hearts, WORDBIES.hearts - 1);
    assert.equal(arrived.rounds[0]?.reason, "timeout");
  });

  it("stops the run while paused and carries on by the pause's length after resume", () => {
    const draw = newDraw();
    const paused = play(beat(started(), 0, draw), { type: "pause", at: 1_000 });
    const held = beat(paused, WORDBIES.walkMs, draw);

    assert.equal(held.hearts, WORDBIES.hearts);
    assert.equal(held.walking.length, 1);

    const resumed = play(held, { type: "resume", at: 11_000 });

    assert.equal(beat(resumed, WORDBIES.walkMs, draw).hearts, WORDBIES.hearts);
    assert.equal(
      beat(resumed, WORDBIES.walkMs + 10_000, draw).hearts,
      WORDBIES.hearts - 1,
    );
  });
});

describe("answerAction", () => {
  /** A run with one Wordbie walking. */
  const oneWalking = () => beat(started(), 0);

  it("knocks out the Wordbie an accepted answer is for, scoring one", () => {
    const state = oneWalking();
    const [wordbie] = state.walking;
    const given = wordbie.round.accepted[0];
    const after = play(state, answerAction(state, pack, given, 500));

    assert.equal(after.score, 1);
    assert.equal(after.walking.length, 0);
    assert.equal(after.fallen[0].wordbie.id, wordbie.id);
  });

  it("locks the input for the stun on a wrong answer and leaves the Wordbie walking", () => {
    const state = oneWalking();
    const after = play(state, answerAction(state, pack, "nothing", 500));

    assert.equal(after.score, 0);
    assert.equal(after.walking.length, 1);
    assert.equal(after.wrongKey, 1);
    assert.equal(after.stunUntil, 500 + WORDBIES.stunMs);
  });
});

describe("wordbiesDraw", () => {
  const opts = { direction: "toBase", difficulty: "easy" } as const;
  const firstItems = (draw: RoundDraw, n: number) =>
    Array.from({ length: n }, () => draw.next().itemId);

  it("works the account's missed items in early, one in each block of rounds", async () => {
    const full = await loadPack("es-en");
    // Easy deals tier 1 only.
    const missed = full.words
      .filter((w) => w.tier === 1)
      .slice(-2)
      .map((w) => w.id);
    const first = firstItems(
      wordbiesDraw(full, opts, missed),
      MISSED_EVERY * 2,
    );

    assert.deepEqual(
      first.filter((id) => missed.includes(id)).sort(),
      [...missed].sort(),
    );
    assert.equal(
      first.slice(0, MISSED_EVERY).filter((id) => missed.includes(id)).length,
      1,
    );
  });

  it("deals a plain shuffle with no missed items, or before they are read", () => {
    for (const missed of [[], undefined]) {
      const first = firstItems(wordbiesDraw(pack, opts, missed), 4);

      assert.deepEqual([...first].sort(), pack.words.map((w) => w.id).sort());
    }
  });
});
