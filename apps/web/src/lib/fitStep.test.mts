/**
 * Unit tests for picking a fit step (the `--fit` text size of a prompt, an
 * answer or a word bank), with stand-in elements for the browser's.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { pickFitStep } from "./fitStep.ts";

const STEPS = [1, 0.85, 0.72, 0.6, 0.5];

/**
 * A stand-in answer `textWidth` wide at full size. With keyboard focus its
 * corners reach 16px past it, as `::after` does in the browser, unless it is
 * marked as being measured.
 */
function answer(textWidth: number, focused = false) {
  const attrs = new Set<string>();
  let fit = 1;

  return {
    style: {
      setProperty: (name: string, value: string) => {
        assert.equal(name, "--fit");
        fit = Number(value);
      },
    },
    toggleAttribute: (name: string, force?: boolean) => {
      if (force ?? !attrs.has(name)) {
        attrs.add(name);
      } else {
        attrs.delete(name);
      }

      return attrs.has(name);
    },
    get scrollWidth() {
      const corners = focused && !attrs.has("data-fitting") ? 32 : 0;

      return textWidth * fit + corners;
    },
    get fit() {
      return fit;
    },
    get marked() {
      return attrs.has("data-fitting");
    },
  };
}

const fitsIn =
  (target: number, els: readonly ReturnType<typeof answer>[]) => () =>
    els.every((el) => el.scrollWidth <= target);

describe("pickFitStep", () => {
  it("keeps full size when the text fits", () => {
    const els = [answer(90)];

    assert.equal(pickFitStep(els, STEPS, fitsIn(100, els)), 1);
    assert.equal(els[0].fit, 1);
  });

  it("takes the largest step at which every element fits", () => {
    const els = [answer(50), answer(130)];

    assert.equal(pickFitStep(els, STEPS, fitsIn(100, els)), 0.72);
    assert.deepEqual(
      els.map((el) => el.fit),
      [0.72, 0.72],
    );
  });

  it("falls back to the smallest step when nothing fits", () => {
    const els = [answer(500)];

    assert.equal(pickFitStep(els, STEPS, fitsIn(100, els)), 0.5);
    assert.equal(els[0].fit, 0.5);
  });

  it("does not count a focused answer's focus corners as its text", () => {
    const els = [answer(90, true), answer(90)];

    assert.equal(pickFitStep(els, STEPS, fitsIn(100, els)), 1);
  });

  it("clears the measuring mark afterwards, so the corners show again", () => {
    const els = [answer(90, true)];

    pickFitStep(els, STEPS, fitsIn(100, els));

    assert.equal(els[0].marked, false);
    assert.equal(els[0].scrollWidth, 122);
  });
});
