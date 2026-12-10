/**
 * Unit tests for a versus Typing race's frame on the server's clock: the
 * countdown's beats up to the race's start, then the seconds left and time up.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { RACE, RULES } from "../../config/game.ts";
import { raceFrame } from "./raceFrame.ts";

const START = 50_000;
const race = { startsAt: START, deadline: START + RACE.runMs, pieces: [] };

describe("raceFrame", () => {
  it("starts the countdown on the first frame", () => {
    assert.deepEqual(
      raceFrame({ phase: "idle", count: 3 }, { ...race, now: START - 4_000 }),
      { action: { type: "countdown" }, secondsLeft: null, running: false },
    );
  });

  it("ticks a beat once the server's clock passes it", () => {
    const early = raceFrame(
      { phase: "countdown", count: 3 },
      {
        ...race,
        now: START - RULES.countdownGoMs - 2 * RULES.countdownBeatMs - 1,
      },
    );
    const due = raceFrame(
      { phase: "countdown", count: 3 },
      { ...race, now: START - RULES.countdownGoMs - 2 * RULES.countdownBeatMs },
    );

    assert.equal(early.action, null);
    assert.deepEqual(due.action, { type: "tick" });
  });

  it("starts the race at the server's start time", () => {
    assert.deepEqual(
      raceFrame({ phase: "countdown", count: 0 }, { ...race, now: START })
        .action,
      { type: "start", pieces: [], at: START },
    );
  });

  it("counts whole seconds left while typing, and runs the frame", () => {
    const step = raceFrame(
      { phase: "playing", count: 0 },
      { ...race, now: START + 1_500 },
    );

    assert.deepEqual(step, {
      action: null,
      secondsLeft: RACE.runMs / 1000 - 1,
      running: true,
    });
  });

  it("never counts more than the race's seconds, even just before the start", () => {
    assert.equal(
      raceFrame({ phase: "playing", count: 0 }, { ...race, now: START - 500 })
        .secondsLeft,
      RACE.runMs / 1000,
    );
  });

  it("is time up at the deadline", () => {
    assert.deepEqual(
      raceFrame(
        { phase: "playing", count: 0 },
        { ...race, now: race.deadline },
      ),
      { action: { type: "timeUp" }, secondsLeft: 0, running: true },
    );
  });
});
