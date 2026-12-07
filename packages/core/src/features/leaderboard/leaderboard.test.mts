/**
 * Unit tests for the Gauntlet leaderboards: ranks with ties, and the
 * viewer's own row.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  type Board,
  isLeaderboards,
  isYou,
  rankBoard,
  yourRow,
} from "./leaderboard.ts";

describe("rankBoard", () => {
  it("numbers best runs from 1, best first", () => {
    assert.deepEqual(
      rankBoard([
        { username: "Nova", rounds: 41 },
        { username: "Tomek", rounds: 30 },
      ]),
      [
        { rank: 1, username: "Nova", rounds: 41 },
        { rank: 2, username: "Tomek", rounds: 30 },
      ],
    );
  });

  it("gives tied runs one rank, kept in the order they came (who reached it first), and skips the ranks they fill", () => {
    assert.deepEqual(
      rankBoard([
        { username: "Moss", rounds: 9 },
        { username: "Ren", rounds: 9 },
        { username: "Juno", rounds: 8 },
      ]),
      [
        { rank: 1, username: "Moss", rounds: 9 },
        { rank: 1, username: "Ren", rounds: 9 },
        { rank: 3, username: "Juno", rounds: 8 },
      ],
    );
  });

  it("is empty for a board with no runs", () => {
    assert.deepEqual(rankBoard([]), []);
  });
});

describe("yourRow", () => {
  it("is a sign-in prompt for a guest, whose runs aren't saved", () => {
    assert.deepEqual(yourRow(null, null), { kind: "signIn" });
  });

  it("is START GAUNTLET for an account with no run on the board", () => {
    assert.deepEqual(yourRow("BraveTiger21", null), {
      kind: "start",
      username: "BraveTiger21",
    });
  });

  it("ranks the account's best run one below the accounts with a better one", () => {
    assert.deepEqual(yourRow("BraveTiger21", { rounds: 14, ahead: 22 }), {
      kind: "ranked",
      rank: 23,
      username: "BraveTiger21",
      rounds: 14,
    });
  });

  it("shares the rank of a tie: only better runs count as ahead", () => {
    assert.deepEqual(yourRow("Ren", { rounds: 41, ahead: 0 }), {
      kind: "ranked",
      rank: 1,
      username: "Ren",
      rounds: 41,
    });
  });
});

describe("isYou", () => {
  const entry = { rank: 10, username: "Alex", rounds: 40 };

  it("marks the viewer's own row in the top 10", () => {
    assert.equal(isYou(entry, yourRow("Alex", { rounds: 40, ahead: 9 })), true);
  });

  it("marks no row for another account, a guest or an account with no run", () => {
    assert.equal(
      isYou(entry, yourRow("Nova", { rounds: 41, ahead: 0 })),
      false,
    );
    assert.equal(isYou(entry, yourRow(null, null)), false);
    assert.equal(isYou(entry, yourRow("Alex", null)), false);
  });
});

describe("isLeaderboards", () => {
  const board: Board = {
    top: [{ username: "pip", rounds: 9, rank: 1 }],
    you: { kind: "ranked", rank: 1, username: "pip", rounds: 9 },
  };
  const modes = { week: board, all: { top: [], you: { kind: "signIn" } } };

  it("takes every board of both modes, and the server's clock", () => {
    assert.equal(
      isLeaderboards({ boards: { normal: modes, ultra: modes }, now: 5 }),
      true,
    );
  });

  it("refuses a missing mode, period or clock", () => {
    assert.equal(isLeaderboards({ boards: { normal: modes }, now: 5 }), false);
    assert.equal(
      isLeaderboards({
        boards: { normal: modes, ultra: { week: board } },
        now: 5,
      }),
      false,
    );
    assert.equal(
      isLeaderboards({ boards: { normal: modes, ultra: modes } }),
      false,
    );
  });

  it("refuses a row that isn't one", () => {
    const bad = {
      ...modes,
      all: { top: [{ username: "pip" }], you: board.you },
    };

    assert.equal(
      isLeaderboards({ boards: { normal: modes, ultra: bad }, now: 5 }),
      false,
    );
    assert.equal(
      isLeaderboards({
        boards: {
          normal: modes,
          ultra: { ...modes, week: { top: [], you: { kind: "boss" } } },
        },
        now: 5,
      }),
      false,
    );
  });
});
