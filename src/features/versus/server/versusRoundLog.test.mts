/**
 * Unit tests for what a versus round adds to each seat's word history
 * (#425, ADR 0008): one landed write in, the seats' round log out.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  answerLog,
  boardTimeoutLog,
  pairLog,
  raceLog,
} from "./versusRoundLog.ts";

const asked = { itemId: "w1", promptId: "w1", promptKind: "toTarget" as const };
const startsAt = new Date("2026-12-05T10:00:00Z");
/** A round with a 5 s fuse started at `startsAt`. */
const played = (r: {
  winner?: "p1" | "p2" | null;
  p1Given?: string | null;
  p2Given?: string | null;
}) => ({
  winner: null,
  p1Given: null,
  p2Given: null,
  fuseMs: 5000,
  deadline: new Date(startsAt.getTime() + 5000),
  ...r,
});
const after = (ms: number) => new Date(startsAt.getTime() + ms);

describe("answerLog", () => {
  it("records right for the seat that answered right first, with what it gave and its answer time", () => {
    assert.deepEqual(
      answerLog(
        played({ winner: "p1", p1Given: "소풍" }),
        asked,
        "p1",
        after(1200),
      ),
      [
        {
          seat: "p1",
          ...asked,
          outcome: "correct",
          given: "소풍",
          answerMs: 1200,
          at: after(1200),
        },
      ],
    );
  });

  it("records wrong for a wrong answer, even before the rival takes the round", () => {
    assert.deepEqual(
      answerLog(played({ p1Given: "x" }), asked, "p1", after(800)),
      [
        {
          seat: "p1",
          ...asked,
          outcome: "wrong",
          given: "x",
          answerMs: 800,
          at: after(800),
        },
      ],
    );
  });

  it("records nothing for the rival's seat when it took the round before you answered", () => {
    const log = answerLog(
      played({ winner: "p2", p2Given: "소풍" }),
      asked,
      "p2",
      after(900),
    );

    assert.deepEqual(
      log.map((l) => [l.seat, l.outcome]),
      [["p2", "correct"]],
    );
  });

  it("records too slow at the deadline for a seat that never answered", () => {
    assert.deepEqual(
      answerLog(played({ p2Given: "y" }), asked, "deadline", after(5000)),
      [
        {
          seat: "p1",
          ...asked,
          outcome: "timeout",
          given: null,
          answerMs: null,
          at: after(5000),
        },
      ],
    );
  });

  it("records nothing more at the deadline for a round already decided", () => {
    assert.deepEqual(
      answerLog(
        played({ winner: "p1", p1Given: "소풍" }),
        asked,
        "deadline",
        after(5000),
      ),
      [],
    );
  });

  it("times a Listening answer from the fuse's start, after the lead", () => {
    const lead = {
      ...played({ winner: "p1", p1Given: "a" }),
      deadline: after(7000),
    };

    assert.equal(answerLog(lead, asked, "p1", after(1500))[0]?.answerMs, 0);
    assert.equal(answerLog(lead, asked, "p1", after(3500))[0]?.answerMs, 1500);
  });
});

const text = (t: string) => ({ text: t, lang: "x", dir: "ltr" as const });
const pair = (id: string) => ({
  itemId: id,
  tier: 1,
  word: text(`${id}-word`),
  meaning: text(`${id}-meaning`),
});
/** A board of three pairs; a tile's key is its item and side. */
const board = {
  itemId: "a",
  promptId: "a",
  promptKind: "matchToTarget" as const,
  board: {
    id: "a,b,c",
    pairs: [pair("a"), pair("b"), pair("c")],
    tiles: [],
    locked: [],
  },
};
const rank = (option: string) => `k:${option}`;

describe("pairLog", () => {
  it("records right for the pair a seat claims, under the match prompt kind", () => {
    assert.deepEqual(
      pairLog(
        board,
        rank,
        "p2",
        "k:b:meaning+k:b:word",
        "b",
        played({}),
        after(2000),
      ),
      [
        {
          seat: "p2",
          itemId: "b",
          promptId: "b",
          promptKind: "matchToTarget",
          outcome: "correct",
          given: "b-meaning",
          answerMs: 2000,
          at: after(2000),
        },
      ],
    );
  });

  it("records wrong for the word tile of a wrong pair, with the tile it was paired with", () => {
    assert.deepEqual(
      pairLog(
        board,
        rank,
        "p1",
        "k:c:meaning+k:a:word",
        null,
        played({}),
        after(700),
      ),
      [
        {
          seat: "p1",
          itemId: "a",
          promptId: "a",
          promptKind: "matchToTarget",
          outcome: "wrong",
          given: "c-meaning",
          answerMs: 700,
          at: after(700),
        },
      ],
    );
  });

  it("records nothing for a wrong pair with no word tile", () => {
    assert.deepEqual(
      pairLog(
        board,
        rank,
        "p1",
        "k:c:meaning+k:a:meaning",
        null,
        played({}),
        after(700),
      ),
      [],
    );
  });
});

describe("boardTimeoutLog", () => {
  it("records too slow for each seat on the board's first pair nobody claimed", () => {
    const log = boardTimeoutLog(
      board,
      { p1Pairs: ["a"], p2Pairs: null },
      after(5000),
    );

    assert.deepEqual(
      log.map((l) => [l.seat, l.itemId, l.outcome, l.given]),
      [
        ["p1", "b", "timeout", null],
        ["p2", "b", "timeout", null],
      ],
    );
  });
});

describe("raceLog", () => {
  const pieces = [
    { itemId: "w1", promptId: "w1", words: ["소풍"] },
    { itemId: "w2", promptId: "g2", words: ["나는", "간다"] },
    { itemId: "w3", promptId: "w3", words: ["밥"] },
  ];

  it("records each piece the send finished, as solo counts it: a sentence once, wrong if any word was", () => {
    assert.deepEqual(
      raceLog(
        pieces,
        "p1",
        1,
        ["소풍", "나는", "가다"],
        after(4000),
        after(1000),
      ),
      [
        {
          seat: "p1",
          itemId: "w2",
          promptId: "g2",
          promptKind: "typing",
          outcome: "wrong",
          given: "나는 가다",
          answerMs: 3000,
          at: after(4000),
        },
      ],
    );
  });

  it("records a right word, and nothing for a piece still being typed", () => {
    assert.deepEqual(
      raceLog(pieces, "p2", 0, ["소풍", "나는"], after(900), startsAt).map(
        (l) => [l.itemId, l.outcome, l.given],
      ),
      [["w1", "correct", "소풍"]],
    );
  });
});
