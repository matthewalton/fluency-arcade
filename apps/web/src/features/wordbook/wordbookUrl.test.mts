/**
 * Unit tests for the Wordbook's URL, which names what the router caches.
 * The language pack is not in it: the server reads it from its cookie.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FIRST_SHOWN } from "@fluency-arcade/core/features/wordbook/shownGroups";
import { NO_FILTERS } from "@fluency-arcade/core/features/wordbook/wordbookFilter";

import { readWordbookUrl, wordbookHref } from "./wordbookUrl.ts";

const paramsOf = (href: string) =>
  Object.fromEntries(new URL(href, "http://x").searchParams);

const PLAIN = { shown: FIRST_SHOWN, filters: NO_FILTERS };

describe("wordbookHref", () => {
  it("leaves out each group at its first rows and no filters", () => {
    assert.equal(wordbookHref(PLAIN), "/wordbook");
  });

  it("names each group showing more, the search and each filter that is set", () => {
    assert.deepEqual(
      paramsOf(
        wordbookHref({
          shown: { ...FIRST_SHOWN, learning: 25 },
          filters: { ...NO_FILTERS, text: "café", game: "gap", tier: 2 },
        }),
      ),
      { learning: "25", q: "café", game: "gap", tier: "2" },
    );
  });
});

describe("readWordbookUrl", () => {
  it("reads what wordbookHref wrote", () => {
    const place = {
      shown: { ...FIRST_SHOWN, due: 25, solid: 45 },
      filters: { ...NO_FILTERS, text: "gato", game: "match" as const, tier: 3 },
    };

    assert.deepEqual(readWordbookUrl(paramsOf(wordbookHref(place))), place);
  });

  it("ignores old tabs, pages, ORDER, When and Run", () => {
    assert.deepEqual(
      readWordbookUrl({
        tab: "best",
        page: "3",
        order: "most",
        when: "7",
        run: "2",
      }),
      PLAIN,
    );
  });

  it("falls back on counts it can't read, never fewer than the first rows", () => {
    assert.deepEqual(
      readWordbookUrl({ due: "2", learning: "-4", new: "x", solid: "2.5" })
        .shown,
      FIRST_SHOWN,
    );
  });

  it("reads every game, Typing race too, ignores an unknown one, and cuts a long search", () => {
    const { filters } = readWordbookUrl({
      game: "typing",
      q: "a".repeat(500),
    });

    assert.equal(filters.game, "typing");
    assert.equal(readWordbookUrl({ game: "chess" }).filters.game, "all");
    assert.equal(filters.text.length, 100);
  });
});
