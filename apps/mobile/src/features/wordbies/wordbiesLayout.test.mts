/**
 * Unit tests for how the app draws a Wordbies run: the walk's steps, how high a word tag sits in a scene the keyboard has made
 * short, room for a tag's answer line (#685), and the app going to the background pausing the run.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { maskedAnswer } from "@fluency-arcade/core/features/wordbies/wordbiesHints";

import { ART } from "../../lib/pixelSteps.ts";
import {
  GROUND,
  HINT,
  hintFont,
  hintWidth,
  runPauseAction,
  TAG,
  TAG_BASE,
  TAG_LIFT,
  tagBottom,
  walkSteps,
} from "./wordbiesLayout.ts";

describe("walkSteps", () => {
  it("takes one step a walk frame", () => {
    assert.equal(walkSteps(14_000), 88);
    assert.equal(walkSteps(6_000), 38);
  });
});

describe("tagBottom", () => {
  const tall = 400;

  it("sits just above its Wordbie at level 0", () => {
    assert.equal(tagBottom(0, tall), TAG_BASE);
    assert.equal(TAG_BASE, 40 * ART + 6);
  });

  it("steps a tag height higher each level while the scene has room", () => {
    assert.equal(tagBottom(2, tall), TAG_BASE + 2 * TAG_LIFT);
  });

  it("steps as far down over its Wordbie when the keyboard has left no room above", () => {
    const short = TAG_BASE + TAG_LIFT;

    assert.equal(tagBottom(1, short), TAG_BASE - TAG_LIFT);
  });

  it("keeps the top level's tag inside the scene when it steps down", () => {
    const top = tagBottom(2, TAG_BASE);

    assert.ok(top < TAG_BASE);
    assert.ok(GROUND + top >= 0);
  });
});

describe("a tag with its answer line", () => {
  // A one-line prompt over its answer line, edges and all.
  const height =
    TAG.font * 1.15 + HINT.lineHeight + 2 * TAG.padY + 2 * TAG.edge;

  it("fits under the tag a level above", () => {
    assert.ok(TAG_BASE + height < tagBottom(1, 400));
    assert.ok(tagBottom(1, 400) + height < tagBottom(2, 400));
  });

  // The longest answers in the packs, by width.
  const long = [
    "le petit-déjeuner",
    "el fin de semana",
    "dowiadywać się",
    "모자 (머리에 쓰는 것)",
    "おやすみなさい",
    "公共汽车",
  ];
  // The tag's room inside its padding and edges.
  const room = TAG.maxWidth - 2 * (TAG.padX + TAG.edge);

  it("fits the longest masked answers on one line inside the tag, still readable", () => {
    for (const answer of long) {
      for (const shown of [1, 4, 99]) {
        const masked = maskedAnswer(answer, shown);
        const font = hintFont(masked);

        assert.ok(hintWidth(masked, font) <= room, masked);
        assert.ok(font >= HINT.minFont, masked);
      }
    }
  });

  it("keeps a short answer at the full size", () => {
    assert.equal(hintFont(maskedAnswer("서다", 1)), HINT.font);
  });

  it("is never bigger than the full size", () => {
    assert.ok(hintFont("_") <= HINT.font);
  });
});

describe("runPauseAction", () => {
  it("pauses the run when the app leaves the screen", () => {
    assert.deepEqual(runPauseAction("background", 5), {
      type: "pause",
      at: 5,
    });
    assert.deepEqual(runPauseAction("inactive", 5), { type: "pause", at: 5 });
  });

  it("resumes it when the app is back", () => {
    assert.deepEqual(runPauseAction("active", 9), { type: "resume", at: 9 });
  });
});
