/**
 * Unit tests for a versus duel's frame: how far the duel reducer is walked
 * each frame from the server's rounds (countdown beats, prompts at their
 * start, outcomes as they arrive, game over), and when the server is nudged.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FUSE_SEGMENTS, RULES } from "../../config/game.ts";
import type { RoomSnapshot, VersusRound } from "./versus.ts";
import {
  firstFrame,
  firstView,
  frameView,
  toRound,
  versusFrame,
} from "./versusFrame.ts";

const START = 10_000;
const FUSE = 8_000;

const round = (n: number, over: Partial<VersusRound> = {}): VersusRound => ({
  n,
  round: {
    itemId: `w${String(n)}`,
    promptId: `w${String(n)}`,
    tier: 1,
    promptKind: "toBase",
    prompt: { text: "perro", lang: "es", dir: "ltr" },
    answerLang: {
      code: "en",
      dir: "ltr",
      name: "English",
      script: "latin",
      keyboards: {},
    },
  },
  fuseMs: FUSE,
  startsAt: START,
  deadline: START + FUSE,
  answered: [],
  result: null,
  ...over,
});

const won = (winner: "p1" | "p2" | null): VersusRound["result"] => ({
  winner,
  reason: winner ? "correct" : "timeout",
  accepted: ["dog"],
  reveal: { text: "dog", lang: "en", dir: "ltr" },
});

type FrameSnapshot = Pick<RoomSnapshot, "rounds" | "forfeit" | "winner">;

const snap = (over: Partial<FrameSnapshot> = {}): FrameSnapshot => ({
  rounds: [round(1)],
  forfeit: null,
  winner: null,
  ...over,
});

const types = (step: ReturnType<typeof versusFrame>) =>
  step.actions.map((a) => a.type);

const at = (now: number, perf = now) => ({ now, perf });
const noGiven = () => undefined;

describe("versusFrame", () => {
  it("starts the countdown and ticks it to the server's beat", () => {
    // One beat and the GO left: the countdown shows 1.
    const left = RULES.countdownGoMs + RULES.countdownBeatMs;
    const step = versusFrame(
      firstFrame(),
      snap(),
      "p1",
      at(START - left),
      noGiven,
    );

    assert.deepEqual(types(step), ["countdown", "tick", "tick"]);
    assert.equal(step.done.count, 1);
  });

  it("shows the first prompt at its start, with a full fuse", () => {
    const step = versusFrame(firstFrame(), snap(), "p1", at(START), noGiven);

    assert.deepEqual(types(step).slice(-1), ["start"]);
    assert.equal(step.done.started, 1);
    assert.equal(step.fuseLit, FUSE_SEGMENTS);
    assert.equal(step.nudge, false);
  });

  it("burns the fuse by the server's clock and nudges once time is up", () => {
    const shown = versusFrame(firstFrame(), snap(), "p1", at(START), noGiven);
    const half = versusFrame(
      shown.done,
      snap(),
      "p1",
      at(START + FUSE / 2),
      noGiven,
    );

    assert.deepEqual(half.actions, []);
    assert.equal(half.fuseLit, FUSE_SEGMENTS / 2);

    const late = versusFrame(
      half.done,
      snap(),
      "p1",
      at(START + FUSE),
      noGiven,
    );

    assert.equal(late.fuseLit, 0);
    assert.equal(late.nudge, true);
  });

  it("resolves a decided round from this seat's side, with what it answered", () => {
    const shown = versusFrame(firstFrame(), snap(), "p2", at(START), noGiven);
    const decided = snap({ rounds: [round(1, { result: won("p1") })] });
    const step = versusFrame(
      shown.done,
      decided,
      "p2",
      at(START + 1_000),
      (n) => (n === 1 ? "cat" : undefined),
    );

    assert.equal(step.actions.length, 1);
    assert.deepEqual(
      { ...step.actions[0], round: undefined },
      {
        type: "resolve",
        loser: "you",
        reason: "correct",
        given: "cat",
        at: START + 1_000,
        round: undefined,
      },
    );
    assert.deepEqual(toRound(decided.rounds[0]).accepted, ["dog"]);
  });

  it("deals the next prompt only after the last outcome, and nudges a late one", () => {
    const shown = versusFrame(firstFrame(), snap(), "p1", at(START), noGiven);
    const decided = snap({ rounds: [round(1, { result: won("p1") })] });
    const resolved = versusFrame(
      shown.done,
      decided,
      "p1",
      at(START + 1_000),
      noGiven,
    );
    const waiting = versusFrame(
      resolved.done,
      decided,
      "p1",
      at(START + 1_000 + RULES.revealMs + 1_500),
      noGiven,
    );

    assert.equal(waiting.nudge, true);

    const next = snap({
      rounds: [
        round(1, { result: won("p1") }),
        round(2, { startsAt: START + 3_000, deadline: START + 3_000 + FUSE }),
      ],
    });
    const step = versusFrame(
      waiting.done,
      next,
      "p1",
      at(START + 3_000),
      noGiven,
    );

    assert.deepEqual(types(step), ["next"]);
    assert.equal(step.fuseLit, FUSE_SEGMENTS);
  });

  it("ends the duel once the winning outcome has been on screen", () => {
    const shown = versusFrame(firstFrame(), snap(), "p1", at(START), noGiven);
    const over = snap({
      rounds: [round(1, { result: won("p1") })],
      winner: "p1",
    });
    const resolved = versusFrame(
      shown.done,
      over,
      "p1",
      at(START + 1_000),
      noGiven,
    );

    assert.ok(!types(resolved).includes("gameOver"));

    const step = versusFrame(
      resolved.done,
      over,
      "p1",
      at(START + 1_000 + RULES.revealMs),
      noGiven,
    );

    assert.deepEqual(types(step), ["gameOver"]);
    assert.deepEqual(
      types(versusFrame(step.done, over, "p1", at(START + 9_000), noGiven)),
      [],
    );
  });

  it("ends at once, mid-round, when a player left", () => {
    const shown = versusFrame(firstFrame(), snap(), "p1", at(START), noGiven);
    const step = versusFrame(
      shown.done,
      snap({ forfeit: "p2" }),
      "p1",
      at(START + 10),
      noGiven,
    );

    assert.deepEqual(step.actions, [{ type: "gameOver", forfeit: true }]);
  });
});

describe("frameView", () => {
  const step = (over: {
    started?: number;
    fuseLit?: number | null;
    pips?: number | null;
  }) => ({
    done: { ...firstFrame(), started: over.started ?? 0 },
    fuseLit: over.fuseLit ?? null,
    pips: over.pips ?? null,
  });

  it("starts before the first prompt, with the fuse full and no pips", () => {
    assert.deepEqual(firstView(), {
      started: 0,
      fuseLit: FUSE_SEGMENTS,
      pips: 0,
    });
  });

  it("takes the frame's prompts shown, fuse and pips", () => {
    assert.deepEqual(
      frameView(firstView(), step({ started: 2, fuseLit: 5, pips: 3 })),
      { started: 2, fuseLit: 5, pips: 3 },
    );
  });

  it("keeps the fuse and pips a frame leaves as they are", () => {
    const view = { started: 1, fuseLit: 4, pips: 2 };

    assert.deepEqual(frameView(view, step({ started: 2 })), {
      started: 2,
      fuseLit: 4,
      pips: 2,
    });
  });

  it("answers the same view when nothing changed, so the screen doesn't redraw", () => {
    const view = { started: 1, fuseLit: 4, pips: 0 };

    assert.equal(frameView(view, step({ started: 1, fuseLit: 4 })), view);
  });
});
