/**
 * Unit tests for the Wordbook's URL, which names the page the router caches.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { NO_FILTERS } from "./wordbookFilter.ts";
import {
  neighbourPages,
  readWordbookUrl,
  wordbookHref,
} from "./wordbookUrl.ts";

const paramsOf = (href: string) =>
  Object.fromEntries(new URL(href, "http://x").searchParams);

describe("wordbookHref", () => {
  it("leaves out MISSED, NEWEST and page 1", () => {
    assert.equal(
      wordbookHref("ko", {
        tab: "missed",
        order: "newest",
        page: 1,
        filters: NO_FILTERS,
      }),
      "/wordbook?pack=ko",
    );
  });

  it("names the search and each filter that is set", () => {
    const filters = {
      text: "café",
      game: "gap",
      tier: 2,
      when: "7",
      run: "3",
    } as const;

    assert.deepEqual(
      paramsOf(
        wordbookHref("fr", { tab: "missed", order: "most", page: 2, filters }),
      ),
      {
        pack: "fr",
        order: "most",
        page: "2",
        q: "café",
        game: "gap",
        tier: "2",
        when: "7",
        run: "3",
      },
    );
  });

  it("reads back as the page it names", () => {
    const query = {
      tab: "best",
      order: "slowest",
      page: 3,
      filters: { ...NO_FILTERS, text: "gato", game: "match", tier: 1 },
    } as const;

    assert.deepEqual(readWordbookUrl(paramsOf(wordbookHref("es", query))), {
      packId: "es",
      query,
    });
  });
});

describe("readWordbookUrl", () => {
  it("falls back to MISSED, NEWEST, page 1 on missing or unknown values", () => {
    assert.deepEqual(
      readWordbookUrl({
        tab: "nope",
        order: "x",
        page: "0",
        game: "chess",
        tier: "1.5",
        when: "9",
        run: "0",
      }),
      {
        packId: null,
        query: {
          tab: "missed",
          order: "newest",
          page: 1,
          filters: NO_FILTERS,
        },
      },
    );
    assert.equal(readWordbookUrl({ page: "2.5" }).query.page, 1);
  });

  it("drops When and RUN on BEST, where they don't apply", () => {
    assert.deepEqual(
      readWordbookUrl({ tab: "best", when: "7", run: "2", game: "gap" }).query
        .filters,
      { ...NO_FILTERS, game: "gap" },
    );
  });

  it("cuts a search longer than the server takes", () => {
    assert.equal(
      readWordbookUrl({ q: "a".repeat(500) }).query.filters.text.length,
      100,
    );
  });

  it("takes the first of a repeated param", () => {
    assert.equal(readWordbookUrl({ pack: ["fr", "ko"] }).packId, "fr");
  });
});

describe("neighbourPages", () => {
  it("prefetches the next and previous page", () => {
    assert.deepEqual(neighbourPages(2, 4), [3, 1]);
  });

  it("stops at either end and on a single page", () => {
    assert.deepEqual(neighbourPages(1, 4), [2]);
    assert.deepEqual(neighbourPages(4, 4), [3]);
    assert.deepEqual(neighbourPages(1, 1), []);
  });
});
