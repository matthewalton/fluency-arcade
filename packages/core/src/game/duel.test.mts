/**
 * Unit tests for the duel reducer's versus path (ADR 0002, 0012).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { duelReducer, type DuelState, initialDuel, padScore } from "./duel.ts";
import type { Round } from "./types.ts";

const lang = { lang: "xx", dir: "ltr" as const };

/** A gap round as versus deals it: no answers yet, the prompt standing in for the reveal. */
const dealt: Round = {
  itemId: "item",
  promptId: "gap",
  tier: 1,
  promptKind: "gap",
  prompt: { ...lang, text: "a ___ c" },
  gap: { before: "a ", after: " c" },
  accepted: [],
  reveal: { ...lang, text: "a ___ c" },
  answerLang: { code: "xx", dir: "ltr", name: "Test", script: "latin" },
  options: ["b", "d", "e"],
};
const decided: Round = {
  ...dealt,
  accepted: ["b"],
  reveal: { ...lang, text: "b" },
};

function playing(): DuelState {
  const countdown = duelReducer(initialDuel(dealt, { versus: true }), {
    type: "countdown",
  });

  return duelReducer(countdown, {
    type: "start",
    round: dealt,
    at: 0,
    fuseMs: 10_000,
  });
}

describe("resolve in versus", () => {
  it("takes the decided round, so the answer can be shown", () => {
    const after = duelReducer(playing(), {
      type: "resolve",
      loser: null,
      reason: "wrong",
      given: "d",
      round: decided,
      at: 1,
    });

    assert.equal(after.round.reveal.text, "b");
    assert.deepEqual(after.rounds.at(-1)?.round.accepted, ["b"]);
    assert.equal(after.outcome?.given, "d");
  });

  it("keeps the round it had when none is given (solo)", () => {
    const after = duelReducer(playing(), {
      type: "resolve",
      loser: "rival",
      reason: "correct",
      at: 1,
    });

    assert.equal(after.round, dealt);
  });

  it("breaks a heart only when someone wins", () => {
    const rivalFirst = duelReducer(playing(), {
      type: "resolve",
      loser: "you",
      reason: "correct",
      given: "d",
      round: decided,
      at: 1,
    });

    assert.equal(rivalFirst.hearts.you, playing().hearts.you - 1);
    const nobody = duelReducer(playing(), {
      type: "resolve",
      loser: null,
      reason: "timeout",
      round: decided,
      at: 1,
    });

    assert.deepEqual(nobody.hearts, playing().hearts);
  });
});

describe("resolve in solo with a chosen pair (Matching pairs)", () => {
  const soloPlaying = (): DuelState => {
    const countdown = duelReducer(
      {
        ...initialDuel(dealt, { minigame: "gap-guard" }),
        lastMissed: ["other"],
      },
      { type: "countdown" },
    );

    return duelReducer(countdown, { type: "start", round: dealt, at: 0 });
  };
  const chosen: Round = { ...dealt, itemId: "other", tier: 3 };

  it("scores and logs the pair the player chose, not the board's lead pair", () => {
    const after = duelReducer(soloPlaying(), {
      type: "resolve",
      loser: "rival",
      reason: "correct",
      round: chosen,
      at: 1,
    });

    assert.equal(after.outcome?.points, 10 * 3);
    assert.equal(after.rounds.at(-1)?.round.itemId, "other");
  });

  it("counts a comeback for the chosen item", () => {
    const after = duelReducer(soloPlaying(), {
      type: "resolve",
      loser: "rival",
      reason: "correct",
      round: chosen,
      at: 1,
    });

    assert.equal(after.outcome?.comeback, true);
    assert.deepEqual(after.lastMissed, []);
  });
});

describe("a Matching pairs board is one stage", () => {
  const pair = (itemId: string) => ({
    itemId,
    tier: 1,
    word: { ...lang, text: itemId },
    meaning: { ...lang, text: itemId },
  });
  const board = (locked: string[]) => ({
    id: "1",
    pairs: [pair("a"), pair("b"), pair("c")],
    tiles: [],
    locked,
  });
  const playingOn = (locked: string[]): DuelState => {
    const round: Round = { ...dealt, itemId: "c", board: board(locked) };
    const countdown = duelReducer(
      initialDuel(round, { minigame: "gap-guard" }),
      { type: "countdown" },
    );

    return duelReducer(countdown, { type: "start", round, at: 0 });
  };

  it("clears when the last pair locks in, whatever the rival's hearts", () => {
    const last = duelReducer(playingOn(["a", "b"]), {
      type: "resolve",
      loser: "rival",
      reason: "correct",
      at: 1,
    });

    assert.equal(last.outcome?.stageCleared, true);
    assert.equal(
      duelReducer(last, { type: "next", round: dealt, at: 2 }).stage,
      2,
    );
  });

  it("does not clear on an earlier pair, even the third right one", () => {
    const state = { ...playingOn(["a"]), hearts: { you: 3, rival: 1 } };
    const after = duelReducer(state, {
      type: "resolve",
      loser: "rival",
      reason: "correct",
      at: 1,
    });

    assert.equal(after.outcome?.stageCleared, false);
  });

  it("a fuse that runs out breaks a heart and does not clear", () => {
    const after = duelReducer(playingOn(["a"]), {
      type: "resolve",
      loser: "you",
      reason: "timeout",
      at: 1,
    });

    assert.equal(after.hearts.you, 2);
    assert.equal(after.outcome?.stageCleared, false);
  });
});

describe("a spoken round's fuse", () => {
  const spoken: Round = { ...decided, spoken: true };

  function startWith(round: Round): DuelState {
    const countdown = duelReducer(
      initialDuel(round, { minigame: "gap-guard" }),
      { type: "countdown" },
    );

    return duelReducer(countdown, { type: "start", round, at: 0 });
  }

  it("waits until the word has been spoken once", () => {
    const state = startWith(spoken);

    assert.equal(state.promptSpoken, false);
    assert.equal(duelReducer(state, { type: "spoken" }).promptSpoken, true);
  });

  it("burns from the start on every other round", () => {
    assert.equal(startWith(decided).promptSpoken, true);
  });

  it("waits again on the next spoken round", () => {
    const resolved = duelReducer(
      duelReducer(startWith(spoken), { type: "spoken" }),
      { type: "resolve", loser: "rival", reason: "correct", at: 1 },
    );
    const next = duelReducer(resolved, { type: "next", round: spoken, at: 2 });

    assert.equal(next.promptSpoken, false);
  });

  it("ignores a late report once the round is over", () => {
    const resolved = duelReducer(startWith(spoken), {
      type: "resolve",
      loser: "you",
      reason: "wrong",
      at: 1,
    });

    assert.equal(duelReducer(resolved, { type: "spoken" }), resolved);
  });
});

describe("resolve in Arena", () => {
  function arenaPlaying(): DuelState {
    const countdown = duelReducer(
      initialDuel(dealt, { versus: true, arena: true }),
      { type: "countdown" },
    );

    return duelReducer(countdown, {
      type: "start",
      round: dealt,
      at: 0,
      fuseMs: 10_000,
    });
  }

  const right = (state: DuelState, at: number) => {
    const hit = duelReducer(state, {
      type: "resolve",
      loser: "rival",
      reason: "correct",
      round: decided,
      at,
    });

    return duelReducer(hit, { type: "next", round: dealt, at, fuseMs: 9_000 });
  };

  it("breaks none of the rival's hearts on a right answer, so play goes on", () => {
    let state = arenaPlaying();

    for (let i = 1; i <= 4; i++) {
      state = right(state, i);
    }

    assert.equal(state.phase, "playing");
    assert.equal(state.hearts.rival, 3);
    assert.equal(state.rounds.length, 4);
  });

  it("ends when your own hearts run out", () => {
    let state = arenaPlaying();

    for (let i = 1; i <= 3; i++) {
      state = duelReducer(state, {
        type: "resolve",
        loser: "you",
        reason: "timeout",
        round: decided,
        at: i,
      });
      state = duelReducer(state, {
        type: "next",
        round: dealt,
        at: i,
        fuseMs: 9_000,
      });
    }

    assert.equal(state.hearts.you, 0);
    assert.equal(state.outcome?.gameOver, true);
  });
});

describe("padScore", () => {
  it("shows a score as four digits, as the HUD and best plates do", () => {
    assert.equal(padScore(0), "0000");
    assert.equal(padScore(42), "0042");
    assert.equal(padScore(12_345), "12345");
  });
});
