/**
 * Unit tests for the visible area a duel pins itself to: the visual viewport's
 * height and top, with a stand-in for the browser's `visualViewport`.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { viewportVars, visibleArea } from "./useViewportHeight.ts";

describe("visibleArea", () => {
  it("is the visual viewport's height and top with the keyboard open", () => {
    assert.deepEqual(visibleArea({ height: 370, offsetTop: 200, scale: 1 }), {
      height: 370,
      top: 200,
    });
  });

  it("is the whole height at the top with no keyboard", () => {
    assert.deepEqual(visibleArea({ height: 844, offsetTop: 0, scale: 1 }), {
      height: 844,
      top: 0,
    });
  });

  it("rounds to whole pixels", () => {
    assert.deepEqual(
      visibleArea({ height: 369.6, offsetTop: 199.5, scale: 1 }),
      { height: 370, top: 200 },
    );
  });

  it("ignores pinch-zoom: the height is unzoomed and the page stays put", () => {
    assert.deepEqual(visibleArea({ height: 422, offsetTop: 150, scale: 2 }), {
      height: 844,
      top: 0,
    });
  });

  it("never sits below the top when Safari bounces past it", () => {
    assert.deepEqual(visibleArea({ height: 844, offsetTop: -30, scale: 1 }), {
      height: 844,
      top: 0,
    });
  });
});

describe("viewportVars", () => {
  it("hands the height and top to CSS", () => {
    assert.deepEqual(viewportVars({ height: 370, top: 200 }), {
      "--vvh": "370px",
      "--vvtop": "200px",
    });
  });

  it("sets nothing while the area isn't known", () => {
    assert.deepEqual(viewportVars(null), {});
  });
});
