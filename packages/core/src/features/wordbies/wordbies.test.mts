/**
 * Unit tests for a Wordbies run's rules: the waves, Wordbies arriving at
 * Stik, knockouts, the stun after a wrong answer and pausing.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { WORDBIES } from "../../config/game.ts";
import type { Round } from "../../game/types.ts";
import {
  initialWordbies,
  spawnDue,
  walkedAtResume,
  waveOf,
  type WordbiesAction,
  wordbiesBest,
  wordbiesReducer,
  type WordbiesState,
} from "./wordbies.ts";

const round = (id: string): Round => ({
  itemId: id,
  promptId: id,
  promptKind: "toTarget",
  tier: 1,
  prompt: { text: id, lang: "en", dir: "ltr" },
  accepted: [`${id}!`],
  reveal: { text: `${id}!`, lang: "ko", dir: "ltr" },
  answerLang: { code: "ko", dir: "ltr", script: "hangul", name: "Korean" },
});

const play = (...actions: WordbiesAction[]): WordbiesState =>
  actions.reduce(wordbiesReducer, initialWordbies());

/** A run that started at 0 ms. */
const started: WordbiesAction[] = [{ type: "start", at: 0 }];

describe("waveOf", () => {
  it("starts with 5 Wordbies walking 14 s, 2.8 s apart", () => {
    assert.deepEqual(waveOf(1), { size: 5, walkMs: 14_000, spawnGapMs: 2_800 });
  });

  it("sends 2 more each wave, walking 1 s faster and 0.2 s closer together", () => {
    assert.deepEqual(waveOf(3), { size: 9, walkMs: 12_000, spawnGapMs: 2_400 });
  });

  it("never walks faster than 6 s or arrives closer than 1.2 s apart", () => {
    assert.deepEqual(waveOf(20), {
      size: 43,
      walkMs: 6_000,
      spawnGapMs: 1_200,
    });
  });
});

describe("Wordbies reaching Stik", () => {
  it("takes one heart and records the item as too slow", () => {
    const s = play(
      ...started,
      { type: "spawn", round: round("night"), at: 0 },
      { type: "clock", at: 14_000 },
    );

    assert.equal(s.hearts, WORDBIES.hearts - 1);
    assert.deepEqual(s.walking, []);
    assert.equal(s.rounds.length, 1);
    assert.equal(s.rounds[0]?.reason, "timeout");
    assert.equal(s.rounds[0]?.round.itemId, "night");
    assert.equal(s.rounds[0]?.answerMs, null);
    assert.equal(s.rounds[0]?.atMs, 14_000);
  });

  it("holds it where it reached Stik while its miss tag shows, then clears it", () => {
    const reached = [
      ...started,
      { type: "spawn", round: round("night"), at: 0 },
      { type: "clock", at: 14_050 },
    ] satisfies WordbiesAction[];

    assert.deepEqual(
      play(...reached).reached.map((r) => [r.wordbie.round.itemId, r.at]),
      [["night", 14_000]],
    );
    assert.equal(
      play(...reached, { type: "clock", at: 15_499 }).reached.length,
      1,
    );
    assert.equal(
      play(...reached, { type: "clock", at: 15_500 }).reached.length,
      0,
    );
  });

  it("is still walking just before its walk is over", () => {
    const s = play(
      ...started,
      { type: "spawn", round: round("night"), at: 0 },
      { type: "clock", at: 13_999 },
    );

    assert.equal(s.hearts, WORDBIES.hearts);
    assert.equal(s.walking.length, 1);
  });

  it("ends the run at 0 hearts, leaving the rest unrecorded", () => {
    const s = play(
      ...started,
      { type: "spawn", round: round("a"), at: 0 },
      { type: "spawn", round: round("b"), at: 100 },
      { type: "spawn", round: round("c"), at: 200 },
      { type: "spawn", round: round("d"), at: 5_000 },
      { type: "clock", at: 14_200 },
    );

    assert.equal(s.phase, "gameOver");
    assert.equal(s.hearts, 0);
    assert.deepEqual(
      s.rounds.map((r) => r.round.itemId),
      ["a", "b", "c"],
    );
  });
});

describe("answering", () => {
  const two: WordbiesAction[] = [
    ...started,
    { type: "spawn", round: round("night"), at: 0 },
    { type: "spawn", round: round("moon"), at: 2_000 },
  ];

  it("knocks out the Wordbie it hits, scoring 1 and recording a right answer", () => {
    const s = play(...two, {
      type: "answer",
      hit: 2,
      given: "moon!",
      at: 5_000,
    });

    assert.equal(s.score, 1);
    assert.deepEqual(
      s.walking.map((w) => w.round.itemId),
      ["night"],
    );
    assert.deepEqual(
      s.fallen.map((f) => [f.wordbie.round.itemId, f.at]),
      [["moon", 5_000]],
    );
    assert.equal(s.rounds[0]?.reason, "correct");
    assert.equal(s.rounds[0]?.given, "moon!");
    assert.equal(s.rounds[0]?.answerMs, 3_000);
    assert.equal(s.rounds[0]?.atMs, 5_000);
  });

  it("locks the input for the stun after a wrong answer, costing no heart", () => {
    const s = play(...two, {
      type: "answer",
      hit: null,
      given: "x",
      at: 5_000,
    });

    assert.equal(s.stunUntil, 5_000 + WORDBIES.stunMs);
    assert.equal(s.hearts, WORDBIES.hearts);
    assert.deepEqual(s.rounds, []);
  });

  it("ignores answers while stunned, and takes them again once it is over", () => {
    const stunned = [
      ...two,
      { type: "answer", hit: null, given: "x", at: 5_000 },
    ] satisfies WordbiesAction[];

    assert.equal(
      play(...stunned, { type: "answer", hit: 1, given: "night!", at: 5_499 })
        .score,
      0,
    );
    assert.equal(
      play(...stunned, { type: "answer", hit: 1, given: "night!", at: 5_500 })
        .score,
      1,
    );
  });

  it("lets a knockout's frames play out, then clears it", () => {
    const hit = [
      ...two,
      { type: "answer", hit: 1, given: "night!", at: 5_000 },
    ] satisfies WordbiesAction[];

    assert.equal(play(...hit, { type: "clock", at: 5_599 }).fallen.length, 1);
    assert.equal(play(...hit, { type: "clock", at: 5_600 }).fallen.length, 0);
  });

  it("scores 0 for a knockout once its tag shows a letter, still saving the heart", () => {
    // night is halfway through its 14 s walk at 7 s: its first letter shows.
    const s = play(
      ...two,
      { type: "answer", hit: 1, given: "night!", at: 7_000 },
      { type: "clock", at: 14_000 },
    );

    assert.equal(s.score, 0);
    assert.equal(s.knocked, 1);
    assert.equal(s.hearts, WORDBIES.hearts);
    assert.equal(s.rounds[0]?.reason, "correct");
  });

  it("scores 1 for a knockout just before its first letter shows", () => {
    const s = play(...two, {
      type: "answer",
      hit: 1,
      given: "night!",
      at: 6_999,
    });

    assert.equal(s.score, 1);
  });
});

describe("waves", () => {
  /** Wave 1's Wordbies, each set off as soon as it is due. */
  const waveOne = (): WordbiesAction[] =>
    Array.from({ length: waveOf(1).size }, (_, i) => ({
      type: "spawn",
      round: round(`w${i}`),
      at: i * waveOf(1).spawnGapMs,
    }));
  const knockAll = (from: number): WordbiesAction[] =>
    Array.from({ length: waveOf(1).size }, (_, i) => ({
      type: "answer",
      hit: i + 1,
      given: `w${i}!`,
      at: from + i,
    }));
  const lastAt = (waveOf(1).size - 1) * waveOf(1).spawnGapMs;

  it("sends the first Wordbie at GO, the next a spawn gap later", () => {
    assert.equal(spawnDue(play(...started), 0), true);

    const one = play(...started, waveOne()[0]);

    assert.equal(spawnDue(one, waveOf(1).spawnGapMs - 1), false);
    assert.equal(spawnDue(one, waveOf(1).spawnGapMs), true);
  });

  it("holds the next Wordbie back while the most are on screen", () => {
    const full = play(
      ...started,
      ...Array.from({ length: WORDBIES.maxOnScreen }, (_, i) => ({
        type: "spawn" as const,
        round: round(`w${i}`),
        at: i,
      })),
    );

    assert.equal(spawnDue(full, 60_000), false);
  });

  it("sends no more than the wave's Wordbies", () => {
    const s = play(...started, ...waveOne(), {
      type: "answer",
      hit: 1,
      given: "w0!",
      at: lastAt + 1,
    });

    assert.equal(spawnDue(s, lastAt + 60_000), false);
  });

  it("shows the next wave's band once the wave's last Wordbie is gone", () => {
    const s = play(...started, ...waveOne(), ...knockAll(lastAt + 1));
    const goneAt = lastAt + waveOf(1).size;

    assert.equal(s.wave, 2);
    assert.equal(s.bandUntil, goneAt + WORDBIES.waveBandMs);
    assert.equal(s.knocked, 0);
    assert.equal(spawnDue(s, goneAt + WORDBIES.waveBandMs - 1), false);
    assert.equal(spawnDue(s, goneAt + WORDBIES.waveBandMs), true);
  });

  it("counts a Wordbie that reached Stik as gone too", () => {
    const s = play(...started, ...waveOne(), ...knockAll(lastAt + 1).slice(1), {
      type: "clock",
      at: waveOf(1).walkMs,
    });

    assert.equal(s.wave, 2);
    assert.equal(s.hearts, WORDBIES.hearts - 1);
  });

  it("walks the next wave's Wordbies faster, and records their rounds in it", () => {
    const s = play(
      ...started,
      ...waveOne(),
      ...knockAll(lastAt + 1),
      { type: "clock", at: 30_000 },
      { type: "spawn", round: round("next"), at: 30_000 },
      { type: "answer", hit: waveOf(1).size + 1, given: "next!", at: 31_000 },
    );

    assert.equal(s.bandUntil, null);
    assert.equal(s.fallen.at(-1)?.wordbie.walkMs, waveOf(2).walkMs);
    assert.equal(s.rounds.at(-1)?.stage, 2);
    assert.equal(s.knocked, 1);
  });

  it("counts the Wordbies knocked out in the wave", () => {
    assert.equal(
      play(...started, ...waveOne(), ...knockAll(lastAt + 1).slice(0, 2))
        .knocked,
      2,
    );
  });
});

describe("pausing while the tab is hidden", () => {
  const paused: WordbiesAction[] = [
    ...started,
    { type: "spawn", round: round("night"), at: 0 },
    { type: "pause", at: 5_000 },
  ];

  it("stops the clock: nothing arrives and nothing sets off", () => {
    const s = play(...paused, { type: "clock", at: 60_000 });

    assert.equal(s.hearts, WORDBIES.hearts);
    assert.equal(spawnDue(s, 60_000), false);
  });

  it("carries on where it stopped, the pause taken off every time", () => {
    const resumed = [
      ...paused,
      { type: "resume", at: 9_000 },
    ] satisfies WordbiesAction[];

    assert.equal(
      play(...resumed, { type: "clock", at: 17_999 }).hearts,
      WORDBIES.hearts,
    );

    const s = play(...resumed, { type: "clock", at: 18_000 });

    assert.equal(s.hearts, WORDBIES.hearts - 1);
    assert.equal(s.rounds[0]?.atMs, 14_000);
    assert.equal(spawnDue(play(...resumed), 2_800 + 4_000 - 1), false);
    assert.equal(spawnDue(play(...resumed), 2_800 + 4_000), true);
  });

  it("tells the scene how far each Wordbie had walked when the run came back", () => {
    const resumed = play(...paused, { type: "resume", at: 9_000 });
    const [walker] = resumed.walking;

    assert.equal(resumed.resumedAt, 9_000);
    assert.equal(walkedAtResume(resumed, walker), 5_000);
    assert.equal(walkedAtResume(play(...paused), walker), 0);
  });

  it("holds a miss tag through the pause, clearing it once its time is up after", () => {
    const reached = [
      ...started,
      { type: "spawn", round: round("night"), at: 0 },
      { type: "clock", at: 14_000 },
      { type: "pause", at: 14_500 },
      { type: "clock", at: 30_000 },
      { type: "resume", at: 20_500 },
    ] satisfies WordbiesAction[];

    assert.equal(play(...reached).reached.length, 1);
    assert.equal(
      play(...reached, { type: "clock", at: 21_499 }).reached.length,
      1,
    );
    assert.equal(
      play(...reached, { type: "clock", at: 21_500 }).reached.length,
      0,
    );
  });

  it("keeps the run clock's last beat for the tags' letters, moved on by the pause", () => {
    const beat = play(...started, { type: "clock", at: 4_000 });

    assert.equal(beat.clockAt, 4_000);
    assert.equal(
      wordbiesReducer(wordbiesReducer(beat, { type: "pause", at: 4_020 }), {
        type: "resume",
        at: 9_020,
      }).clockAt,
      9_000,
    );
  });

  it("takes no answers while paused", () => {
    assert.equal(
      play(...paused, { type: "answer", hit: 1, given: "night!", at: 6_000 })
        .score,
      0,
    );
  });
});

describe("an account's best", () => {
  it("reads the Wordbies best from the pack's best scores, 0 before a first run", () => {
    assert.equal(wordbiesBest({ wordbies: 12, "word-strike": 40 }), 12);
    assert.equal(wordbiesBest({ "word-strike": 40 }), 0);
  });
});

describe("a run started with the account's best", () => {
  it("marks no new best for a run under it", () => {
    const actions: WordbiesAction[] = [
      ...started,
      { type: "spawn", round: round("a"), at: 0 },
      { type: "answer", hit: 1, given: "a!", at: 100 },
      { type: "spawn", round: round("b"), at: 100 },
      { type: "spawn", round: round("c"), at: 100 },
      { type: "spawn", round: round("d"), at: 100 },
      { type: "clock", at: 100 + WORDBIES.walkMs },
    ];
    const state = actions.reduce(wordbiesReducer, initialWordbies(2));

    assert.equal(state.best, 2);
    assert.equal(state.newBest, false);
  });

  it("keeps a guest's best null", () => {
    assert.equal(play(...started).best, null);
  });
});
