/**
 * Unit tests for the Wordbook's URL, which names the page the router caches.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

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
      wordbookHref("ko", { tab: "missed", order: "newest", page: 1 }),
      "/wordbook?pack=ko",
    );
  });

  it("reads back as the page it names", () => {
    const query = { tab: "best", order: "slowest", page: 3 } as const;

    assert.deepEqual(readWordbookUrl(paramsOf(wordbookHref("es", query))), {
      packId: "es",
      query,
    });
  });
});

describe("readWordbookUrl", () => {
  it("falls back to MISSED, NEWEST, page 1 on missing or unknown values", () => {
    assert.deepEqual(readWordbookUrl({ tab: "nope", order: "x", page: "0" }), {
      packId: null,
      query: { tab: "missed", order: "newest", page: 1 },
    });
    assert.equal(readWordbookUrl({ page: "2.5" }).query.page, 1);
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
