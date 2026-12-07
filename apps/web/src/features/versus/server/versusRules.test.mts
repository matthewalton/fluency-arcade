/**
 * Unit tests for the versus referee's match rules (ADR 0012): hearts left,
 * who won and who forfeited, worked out from a room's rounds.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { VERSUS } from "@fluency-arcade/core/config/game";

import {
  endsAtDeadline,
  forfeitOf,
  heartsOf,
  lateRoundMs,
  matchOver,
  presenceDue,
  scoreOf,
  stuckMidMatch,
  winnerOf,
} from "./versusRules.ts";

const stayed = { p1Left: false, p2Left: false };
/** A match's score with these hearts left and no draw. */
const won = (hearts: { p1: number; p2: number }) => ({ hearts, drawn: false });
const race = (winner: "p1" | "p2" | null, outcome: "timeout" | null) => [
  { minigame: "typing-race" as const, winner, outcome },
];

describe("heartsOf", () => {
  it("breaks one heart of the other seat for each round won", () => {
    assert.deepEqual(
      heartsOf(
        (["p1", null, "p1"] as const).map((winner) => ({
          winner,
          outcome: "correct" as const,
          minigame: "word-strike" as const,
        })),
      ),
      { p1: 3, p2: 1 },
    );
  });
});

describe("winnerOf", () => {
  it("is nobody while both players have hearts and stay", () => {
    assert.equal(winnerOf(stayed, won({ p1: 1, p2: 2 })), null);
  });

  it("is the last player with hearts", () => {
    assert.equal(winnerOf(stayed, won({ p1: 0, p2: 2 })), "p2");
  });

  it("is the player who stayed when the other left mid-match", () => {
    assert.equal(
      winnerOf({ p1Left: true, p2Left: false }, won({ p1: 3, p2: 1 })),
      "p2",
    );
  });
});

describe("forfeitOf", () => {
  it("is the seat that left before the match was won", () => {
    assert.equal(
      forfeitOf({ p1Left: false, p2Left: true }, won({ p1: 2, p2: 2 })),
      "p2",
    );
  });

  it("is nobody when the leaver left after the match was won", () => {
    assert.equal(
      forfeitOf({ p1Left: true, p2Left: false }, won({ p1: 0, p2: 2 })),
      null,
    );
  });

  it("is nobody when both left", () => {
    assert.equal(
      forfeitOf({ p1Left: true, p2Left: true }, won({ p1: 2, p2: 2 })),
      null,
    );
  });
});

describe("a Typing race match", () => {
  it("is one race: the loser's one heart breaks", () => {
    assert.deepEqual(scoreOf(race("p2", "timeout")), {
      hearts: { p1: 0, p2: 1 },
      drawn: false,
    });
    assert.equal(winnerOf(stayed, scoreOf(race("p2", "timeout"))), "p2");
  });

  it("is a draw when the race ends with nobody ahead", () => {
    const score = scoreOf(race(null, "timeout"));

    assert.deepEqual(score, { hearts: { p1: 1, p2: 1 }, drawn: true });
    assert.equal(winnerOf(stayed, score), null);
    assert.ok(matchOver(score));
  });

  it("is still on while the race runs", () => {
    assert.ok(!matchOver(scoreOf(race(null, null))));
  });

  it("is lost by leaving mid-race, but not by leaving after a draw", () => {
    const left = { p1Left: true, p2Left: false };

    assert.equal(forfeitOf(left, scoreOf(race(null, null))), "p1");
    assert.equal(forfeitOf(left, scoreOf(race(null, "timeout"))), null);
  });
});

describe("endsAtDeadline", () => {
  const deadline = new Date(Date.UTC(2026, 11, 4, 12, 1));
  const after = new Date(deadline.getTime() + 1);
  const open = { outcome: null, deadline };

  it("ends an open round once its deadline has passed", () => {
    assert.ok(endsAtDeadline(stayed, open, after));
    assert.ok(!endsAtDeadline(stayed, open, new Date(deadline.getTime() - 1)));
  });

  it("leaves a decided round as it is", () => {
    assert.ok(!endsAtDeadline(stayed, { outcome: "timeout", deadline }, after));
  });

  // A race or a Matching pairs board judged after a forfeit could hand the win to the leaver.
  it("never ends a round once a seat has left: the match is already over", () => {
    assert.ok(!endsAtDeadline({ p1Left: false, p2Left: true }, open, after));
  });
});

describe("stuckMidMatch", () => {
  const joined = { p2Token: "token", ...stayed };
  const strike = (winner: "p1" | "p2" | null) => ({
    winner,
    outcome: winner ? ("correct" as const) : null,
    minigame: "word-strike" as const,
  });

  it("is a joined room with no winner where both players stayed", () => {
    assert.equal(stuckMidMatch(joined, [strike("p1"), strike(null)]), true);
  });

  it("is not a room nobody joined", () => {
    assert.equal(stuckMidMatch({ ...joined, p2Token: null }, []), false);
  });

  it("is not a match already won", () => {
    assert.equal(
      stuckMidMatch(joined, [strike("p1"), strike("p1"), strike("p1")]),
      false,
    );
  });

  it("is not a match a player left", () => {
    assert.equal(
      stuckMidMatch({ ...joined, p2Left: true }, [strike(null)]),
      false,
    );
  });

  it("is not a Typing race that ended in a draw", () => {
    assert.equal(stuckMidMatch(joined, race(null, "timeout")), false);
  });
});

describe("lateRoundMs", () => {
  const deadline = new Date(100_000);

  it("is how long ago the round's time ran out, past the late threshold", () => {
    assert.equal(lateRoundMs({ deadline }, new Date(112_500)), 12_500);
  });

  it("is null for a round ended within the threshold", () => {
    assert.equal(lateRoundMs({ deadline }, new Date(110_000)), null);
  });
});

describe("presenceDue", () => {
  const first = { startsAt: new Date(100_000) };
  const after = (ms: number) => new Date(100_000 + ms);

  it("is false before the first round is dealt", () => {
    assert.equal(presenceDue(undefined, after(60_000)), false);
  });

  it("is false while a browser may still be connecting after the first prompt (#546)", () => {
    assert.equal(presenceDue(first, after(0)), false);
    assert.equal(presenceDue(first, after(VERSUS.connectGraceMs - 1)), false);
  });

  it("is true once the first prompt has shown for the grace", () => {
    assert.equal(presenceDue(first, after(VERSUS.connectGraceMs)), true);
  });
});
