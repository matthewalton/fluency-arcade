/**
 * Unit tests for the same-answer rule, on made-up words under the Spanish and French packs' matching.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { loadPack } from "../../../packs/index.ts";
import type { LanguagePack, WordItem } from "../../../packs/types.ts";
import { sameAnswer } from "./sameAnswer.ts";

const es = await loadPack("es-en");
const fr = await loadPack("fr-en");

const word = (
  target: string,
  base: string[],
  targetAlt?: string[],
): WordItem => ({ kind: "word", id: target, tier: 1, target, base, targetAlt });

/** The rule must not depend on which word comes first. */
function check(
  pack: LanguagePack,
  a: WordItem,
  b: WordItem,
  expected: boolean,
) {
  assert.equal(sameAnswer(pack, a, b), expected);
  assert.equal(sameAnswer(pack, b, a), expected);
}

describe("two words are the same answer", () => {
  it("with a meaning in common, whatever its case or word-class marker", () =>
    check(
      es,
      word("el camino", ["road", "way"]),
      word("la forma", ["Way", "shape"]),
      true,
    ));

  it("when only one meaning's clarifier is optional enough to accept the other", () =>
    check(
      es,
      word("amar", ["to love (a person)"]),
      word("encantar", ["love"]),
      true,
    ));

  it("when their target forms differ only by a leading article", () =>
    check(
      es,
      word("el policía", ["officer"]),
      word("la policía", ["police"]),
      true,
    ));

  it("when their target forms differ only by accents", () =>
    check(es, word("el papá", ["dad"]), word("el papa", ["pope"]), true));

  it("when one is another way of writing the other", () =>
    check(
      es,
      word("caro", ["expensive"], ["cara"]),
      word("la cara", ["face"]),
      true,
    ));

  it("when a target form differs only by an elided article", () =>
    check(fr, word("l'aide", ["help"]), word("aide", ["assistant"]), true));
});

describe("two words are not the same answer", () => {
  it("when their meanings are told apart by different clarifiers", () =>
    check(
      es,
      word("perder", ["to lose (an item)"]),
      word("caer", ["to lose (a game)"]),
      false,
    ));

  it("when one meaning only contains the other", () =>
    check(
      es,
      word("el camino", ["way"]),
      word("lejos", ["a long way"]),
      false,
    ));

  it("when nothing is shared", () =>
    check(es, word("el perro", ["dog"]), word("el gato", ["cat"]), false));
});
