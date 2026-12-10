/**
 * Unit tests for the HUD labels screen readers hear in Typing race and
 * Matching pairs: a count of 1 reads in the singular, any other in the plural.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { en, type InterfaceText } from "@fluency-arcade/core/i18n/en";
import { createTranslator } from "next-intl";

const messages: InterfaceText = en;
const t = createTranslator({ locale: "en", messages });

describe("HUD aria labels", () => {
  it("reads the time left as one second or many", () => {
    assert.equal(t("race.timeLeftAria", { n: 1 }), "Time left 1 second");
    assert.equal(t("race.timeLeftAria", { n: 2 }), "Time left 2 seconds");
  });

  it("reads the speed as one word per minute or many", () => {
    assert.equal(t("race.wpmAria", { n: 1 }), "1 word per minute");
    assert.equal(t("race.wpmAria", { n: 2 }), "2 words per minute");
  });

  it("reads a racer's words right as one word or many", () => {
    assert.equal(
      t("race.wordsRightAria", { name: "You", n: 1 }),
      "You: 1 word right",
    );
    assert.equal(
      t("race.wordsRightAria", { name: "You", n: 2 }),
      "You: 2 words right",
    );
  });

  it("reads a player's pairs as one pair or many", () => {
    assert.equal(t("versus.pairsAria", { who: "You", n: 1 }), "You: 1 pair");
    assert.equal(t("versus.pairsAria", { who: "You", n: 2 }), "You: 2 pairs");
  });
});
