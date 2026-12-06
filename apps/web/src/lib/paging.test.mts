/**
 * Unit tests for the Wordbook's page maths.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { pageWindow } from "./paging.ts";

describe("pageWindow", () => {
  it("gives one page for an empty list", () => {
    assert.deepEqual(pageWindow(1, 0, 20), {
      page: 1,
      pageCount: 1,
      offset: 0,
    });
  });

  it("counts a part-filled last page", () => {
    assert.equal(pageWindow(1, 20, 20).pageCount, 1);
    assert.equal(pageWindow(1, 21, 20).pageCount, 2);
    assert.equal(pageWindow(1, 70, 20).pageCount, 4);
  });

  it("offsets each page by the pages before it", () => {
    assert.deepEqual(pageWindow(3, 70, 20), {
      page: 3,
      pageCount: 4,
      offset: 40,
    });
    assert.deepEqual(pageWindow(4, 70, 20), {
      page: 4,
      pageCount: 4,
      offset: 60,
    });
  });

  it("clamps a page past the end to the last page", () => {
    assert.deepEqual(pageWindow(7, 70, 20), {
      page: 4,
      pageCount: 4,
      offset: 60,
    });
    assert.deepEqual(pageWindow(2, 0, 20), {
      page: 1,
      pageCount: 1,
      offset: 0,
    });
  });

  it("clamps a page before the start to page 1", () => {
    assert.deepEqual(pageWindow(0, 70, 20), {
      page: 1,
      pageCount: 4,
      offset: 0,
    });
    assert.deepEqual(pageWindow(-3, 70, 20), {
      page: 1,
      pageCount: 4,
      offset: 0,
    });
  });
});
