// An opened row is revealed once, at open, in the list's own scroll box, and
// only when it won't fit where it is (#381).
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { revealRow, revealTop } from "./revealRow.ts";

describe("revealTop", () => {
  const view = { top: 100, height: 400 };

  it("leaves a row that fits where it is", () => {
    assert.equal(revealTop(view, { top: 120, height: 300 }), null);
    assert.equal(revealTop(view, { top: 100, height: 400 }), null);
  });

  it("lifts a row that runs past the bottom just enough to show it all", () => {
    assert.equal(revealTop(view, { top: 400, height: 200 }), 200);
  });

  it("brings a row cut off at the top down to its top", () => {
    assert.equal(revealTop(view, { top: 80, height: 100 }), 80);
  });

  it("shows the top of a row taller than the list", () => {
    assert.equal(revealTop(view, { top: 300, height: 463 }), 300);
    assert.equal(revealTop(view, { top: 50, height: 463 }), 50);
  });
});

/**
 * A list 356px tall scrolled to 200, holding a row whose head is 60px tall and
 * whose details are `shown` px of `full` px open (the drawer opens from 0).
 */
function fakeList(rowTopOnScreen: number, shown: number, full: number) {
  const scrolls: number[] = [];
  const listRect = { top: 100, height: 359 };
  const list = {
    scrollTop: 200,
    clientHeight: 356,
    clientTop: 3,
    getBoundingClientRect: () => listRect,
    scrollTo: ({ top }: { top: number }) => {
      scrolls.push(top);
      list.scrollTop = top;
    },
  };
  const row = {
    getBoundingClientRect: () => ({
      top: rowTopOnScreen - (list.scrollTop - 200),
      height: 60 + shown,
    }),
  };
  const details = {
    scrollHeight: full,
    getBoundingClientRect: () => ({ height: shown }),
  };

  return { list, row, details, scrolls };
}

describe("revealRow", () => {
  it("scrolls once at open, by the details' full height, not the drawer's", () => {
    const { list, row, details, scrolls } = fakeList(300, 0, 200);

    revealRow(list, row, details);

    // Row starts 197px into the view: 197 + 260 = 457 runs 101px past 356.
    assert.deepEqual(scrolls, [301]);
  });

  it("doesn't scroll again once the drawer has opened", () => {
    const { list, row, details, scrolls } = fakeList(300, 0, 200);

    revealRow(list, row, details);
    const opened = {
      ...details,
      getBoundingClientRect: () => ({ height: 200 }),
    };
    const openRow = {
      getBoundingClientRect: () => ({
        top: 300 - (list.scrollTop - 200),
        height: 260,
      }),
    };

    revealRow(list, openRow, opened);

    assert.equal(scrolls.length, 1);
  });

  it("leaves the list still when the opened row fits", () => {
    const { list, row, details, scrolls } = fakeList(120, 0, 200);

    revealRow(list, row, details);

    assert.deepEqual(scrolls, []);
  });
});
