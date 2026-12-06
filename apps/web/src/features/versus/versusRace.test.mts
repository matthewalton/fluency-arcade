/**
 * Unit tests for a versus Typing race (ADR 0012): the text the server deals,
 * how it judges and counts each seat's finished words, and who wins the race.
 * Run against the real packs.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { RACE } from "@fluency-arcade/core/config/game";
import {
  askableGaps,
  listPacks,
  loadPack,
} from "@fluency-arcade/core/packs/index";

import {
  appendTyped,
  dealRace,
  raceMissesOf,
  racePiecesOf,
  raceProgress,
  raceWinner,
  raceWordsOf,
} from "./versusRace.ts";

const packs = await Promise.all(listPacks().map((m) => loadPack(m.id)));

describe("dealRace", () => {
  it("deals more words than anyone can type in a run, in every pack and text", () => {
    for (const pack of packs) {
      for (const text of ["words", "sentences"] as const) {
        const words = raceWordsOf(pack, dealRace(pack, text, "normal"));

        assert.ok(words.length >= RACE.versusWords, `${pack.meta.id} ${text}`);
      }
    }
  });

  it("deals gap sentences for SENTENCES where the pack has them", () => {
    const pack = packs.find((p) => askableGaps(p).length > 0);

    assert.ok(pack);

    const pieces = racePiecesOf(pack, dealRace(pack, "sentences", "hard"));

    assert.ok(pieces.every((p) => pack.gaps.some((g) => g.id === p.promptId)));
  });

  it("is one prompt id, so the race's round keeps its whole text", () => {
    const pack = packs[0];
    const promptId = dealRace(pack, "words", "easy");

    assert.equal(typeof promptId, "string");
    assert.deepEqual(
      racePiecesOf(pack, promptId).map((p) => p.promptId),
      promptId.split(","),
    );
  });
});

describe("raceProgress", () => {
  const words = ["Hola,", "¿qué", "tal?", "Bien."];

  it("counts finished words, and those typed exactly as dealt as right", () => {
    assert.deepEqual(raceProgress(words, ["Hola,", "que", "tal?"]), {
      finished: 3,
      right: 2,
    });
  });

  it("judges accents, capitals and punctuation strictly, as solo does", () => {
    assert.deepEqual(raceProgress(words, ["hola,", "¿qué", "tal"]), {
      finished: 3,
      right: 1,
    });
  });

  it("is nothing before the first word", () => {
    assert.deepEqual(raceProgress(words, null), { finished: 0, right: 0 });
  });
});

describe("raceWinner", () => {
  it("is the seat with more words right, whoever finished more", () => {
    assert.equal(
      raceWinner({
        p1: { finished: 30, right: 20 },
        p2: { finished: 22, right: 21 },
      }),
      "p2",
    );
  });

  it("is nobody on a tie: a draw", () => {
    assert.equal(
      raceWinner({
        p1: { finished: 9, right: 8 },
        p2: { finished: 8, right: 8 },
      }),
      null,
    );
  });
});

describe("appendTyped", () => {
  it("adds words finished after the ones the server has", () => {
    assert.deepEqual(appendTyped(["a"], 1, ["b", "c"], 5), ["a", "b", "c"]);
    assert.deepEqual(appendTyped(null, 0, ["a"], 5), ["a"]);
  });

  it("refuses words that don't start where the server's end, so none is sent twice or rewritten", () => {
    assert.equal(appendTyped(["a", "b"], 1, ["x"], 5), null);
    assert.equal(appendTyped(["a"], 2, ["c"], 5), null);
  });

  it("refuses more words than were dealt, and an empty send", () => {
    assert.equal(appendTyped(["a"], 1, ["b", "c"], 2), null);
    assert.equal(appendTyped(["a"], 1, [], 5), null);
  });
});

describe("raceMissesOf", () => {
  const pieces = [
    { itemId: "w1", promptId: "w1", words: ["llave"] },
    {
      itemId: "g1",
      promptId: "g1",
      words: ["Es", "décimo."],
      translation: "It's tenth.",
    },
  ];

  it("lists each mistyped word with what was typed and the piece it is in", () => {
    assert.deepEqual(raceMissesOf(pieces, ["llave", "Es", "decimo."]), [
      { shown: "décimo.", typed: "decimo.", piece: pieces[1] },
    ]);
  });

  it("is empty before the first word", () => {
    assert.deepEqual(raceMissesOf(pieces, []), []);
  });
});
