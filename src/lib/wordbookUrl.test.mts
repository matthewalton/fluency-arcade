/**
 * Unit tests for the Wordbook's URL, which names the page the router caches.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { NO_FILTERS } from "./wordbookFilter.ts";
import { escapePlace, readWordbookUrl, wordbookHref } from "./wordbookUrl.ts";

const paramsOf = (href: string) =>
  Object.fromEntries(new URL(href, "http://x").searchParams);

const PLAIN = {
  query: { tab: "missed", order: "newest", page: 1 },
  filters: NO_FILTERS,
  open: null,
} as const;

describe("wordbookHref", () => {
  it("leaves out MISSED, NEWEST, page 1, no filters and no open row", () => {
    assert.equal(wordbookHref("ko", PLAIN), "/wordbook?pack=ko");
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
        wordbookHref("fr", {
          ...PLAIN,
          query: { tab: "missed", order: "most", page: 2 },
          filters,
        }),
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

  it("names the open row", () => {
    assert.equal(
      paramsOf(wordbookHref("ko", { ...PLAIN, open: "사람.person" })).open,
      "사람.person",
    );
  });

  it("reads back as the page it names", () => {
    const view = {
      query: { tab: "best", order: "slowest", page: 3 },
      filters: { ...NO_FILTERS, text: "gato", game: "match", tier: 1 },
      open: "gato.cat",
    } as const;

    assert.deepEqual(readWordbookUrl(paramsOf(wordbookHref("es", view))), {
      packId: "es",
      ...view,
    });
  });
});

describe("readWordbookUrl", () => {
  it("falls back to MISSED, NEWEST, page 1 and no filters on missing or unknown values", () => {
    assert.deepEqual(
      readWordbookUrl({
        tab: "nope",
        order: "x",
        page: "0",
        game: "chess",
        tier: "1.5",
        when: "9",
        run: "0",
        open: "",
      }),
      { packId: null, ...PLAIN },
    );
    assert.equal(readWordbookUrl({ page: "2.5" }).query.page, 1);
  });

  it("drops When and RUN on BEST, where they don't apply", () => {
    assert.deepEqual(
      readWordbookUrl({ tab: "best", when: "7", run: "2", game: "gap" })
        .filters,
      { ...NO_FILTERS, game: "gap" },
    );
  });

  it("cuts a long search", () => {
    assert.equal(
      readWordbookUrl({ q: "a".repeat(500) }).filters.text.length,
      100,
    );
  });

  it("takes the first of a repeated param", () => {
    assert.equal(readWordbookUrl({ pack: ["fr", "ko"] }).packId, "fr");
  });
});

describe("escapePlace", () => {
  it("closes the open row and keeps the rest of the place", () => {
    const open = { ...PLAIN, query: { ...PLAIN.query, page: 3 }, open: "w12" };

    assert.deepEqual(escapePlace(open), { ...open, open: null });
  });

  it("is null with no row open, so Escape goes on to BACK", () => {
    assert.equal(escapePlace(PLAIN), null);
  });
});
