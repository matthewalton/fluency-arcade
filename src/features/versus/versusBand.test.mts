/**
 * Unit tests for the versus band: who struck first, nobody right, or this
 * player out of the round.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createTranslator } from "next-intl";

import type { Outcome } from "../../game/types.ts";
import { en, type InterfaceText } from "../../i18n/en.ts";
import { versusBand } from "./versusBand.ts";

const messages: InterfaceText = en;
const t = createTranslator({ locale: "en", messages });

const outcome = (o: Pick<Outcome, "loser" | "reason">): Outcome => ({
  ...o,
  points: 0,
  stageCleared: false,
  comeback: false,
  gameOver: false,
});
const rival = "PLAYER 2";
const resolving = (o: Pick<Outcome, "loser" | "reason">) =>
  versusBand(
    {
      phase: "resolving",
      outcome: outcome(o),
      out: false,
      rivalName: rival,
    },
    t,
  );

describe("versusBand", () => {
  it("cheers when this player struck first", () => {
    assert.deepEqual(resolving({ loser: "rival", reason: "correct" }), {
      tone: "right",
      label: t("versus.youFirst", { rival }),
      word: "cheer",
    });
  });

  it("names the rival when they struck first, with the answer", () => {
    assert.deepEqual(resolving({ loser: "you", reason: "correct" }), {
      tone: "wrong",
      label: t("versus.rivalFirst", { rival }),
      word: "reveal",
    });
  });

  it("says how long a bot took when it struck first, with the answer", () => {
    assert.deepEqual(
      versusBand(
        {
          phase: "resolving",
          outcome: outcome({ loser: "you", reason: "correct" }),
          out: false,
          rivalName: "DASH",
          rivalMs: 1_840,
        },
        t,
      ),
      { tone: "wrong", label: "DASH GOT IT IN 1.8s", word: "reveal" },
    );
  });

  it("says nobody was right, both wrong or both too slow, with the answer", () => {
    assert.deepEqual(resolving({ loser: null, reason: "wrong" }), {
      tone: "none",
      label: en.versus.bothWrong,
      word: "reveal",
    });
    assert.deepEqual(resolving({ loser: null, reason: "timeout" }), {
      tone: "none",
      label: en.versus.bothSlow,
      word: "reveal",
    });
  });

  it("shows the locked line while this player is out of an open round", () => {
    assert.deepEqual(
      versusBand(
        {
          phase: "playing",
          outcome: null,
          out: true,
          rivalName: rival,
        },
        t,
      ),
      { tone: "out", label: en.versus.lockedOut, word: null },
    );
  });

  it("shows nothing while the round is open and this player is still in", () => {
    assert.equal(
      versusBand(
        {
          phase: "playing",
          outcome: null,
          out: false,
          rivalName: rival,
        },
        t,
      ),
      null,
    );
  });
});

describe("versusBand on a shared Matching pairs board", () => {
  const onBoard = (
    o: Pick<Outcome, "loser" | "reason">,
    you: number,
    them: number,
  ) =>
    versusBand(
      {
        phase: "resolving",
        outcome: outcome(o),
        out: false,
        rivalName: rival,
        board: { you, rival: them, pips: 0 },
      },
      t,
    );

  it("cheers when this player took the board, with the pairs, theirs first", () => {
    assert.deepEqual(onBoard({ loser: "rival", reason: "correct" }, 4, 2), {
      tone: "right",
      label: "YOU TAKE THE BOARD 4–2",
      word: "cheer",
    });
  });

  it("names the rival when they took it, with no single answer to show", () => {
    assert.deepEqual(onBoard({ loser: "you", reason: "timeout" }, 1, 2), {
      tone: "wrong",
      label: t("versus.boardLost", { rival, theirs: 2, mine: 1 }),
      word: null,
    });
  });

  it("says DRAW at equal pairs, with TIME UP when the fuse ran out", () => {
    assert.deepEqual(onBoard({ loser: null, reason: "correct" }, 3, 3), {
      tone: "none",
      label: "DRAW 3–3",
      word: null,
    });
    assert.deepEqual(onBoard({ loser: null, reason: "timeout" }, 2, 2), {
      tone: "none",
      label: "TIME UP · DRAW 2–2",
      word: null,
    });
  });

  it("says WRONG with the lockout's pips left while a wrong pair holds this player off", () => {
    assert.deepEqual(
      versusBand(
        {
          phase: "playing",
          outcome: null,
          out: true,
          rivalName: rival,
          board: { you: 1, rival: 1, pips: 2 },
        },
        t,
      ),
      { tone: "out", label: en.versus.wrongPair, word: null, pips: 2 },
    );
  });
});
