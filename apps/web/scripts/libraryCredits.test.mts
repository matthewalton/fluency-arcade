/**
 * The Credits page's library list is bundled (`libraryCredits.json`), not
 * read at request time: these check it still matches `package.json`.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import { LIBRARY_CREDITS } from "../src/features/legal/credits.ts";
import { libraryCredits } from "./libraryCredits.mts";

test("lists each runtime dependency in package.json, and no dev tool", () => {
  const names = libraryCredits(process.cwd()).map((c) => c.name);

  assert.ok(names.includes("next") && names.includes("jszip"));
  assert.ok(!names.includes("typescript"));
  assert.deepEqual(names, [...names].sort());
});

test("the bundled library list matches package.json", () => {
  assert.deepEqual(
    LIBRARY_CREDITS,
    libraryCredits(process.cwd()),
    "The library credits are stale: run pnpm credits:libraries",
  );
});

test("leaves out our own workspace packages", () => {
  const names = libraryCredits(process.cwd()).map((c) => c.name);

  assert.ok(!names.some((name) => name.startsWith("@fluency-arcade/")));
});
