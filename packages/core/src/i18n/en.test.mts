/**
 * Unit tests for the interface text.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { en } from "./en.ts";

/** Every string in a text value, with the key path that leads to it. */
function strings(value: unknown, path: string): [string, string][] {
  if (typeof value === "string") {
    return [[path, value]];
  }

  if (Array.isArray(value)) {
    return value.flatMap((item, i) => strings(item, `${path}[${i}]`));
  }

  if (typeof value === "object" && value !== null) {
    return Object.entries(value).flatMap(([key, item]) =>
      strings(item, path ? `${path}.${key}` : key),
    );
  }

  return [];
}

describe("en", () => {
  it('never says "fuse": the interface says time (GLOSSARY: Fuse)', () => {
    const saysFuse = strings(en, "").filter(([, text]) =>
      /\bfuse\b/i.test(text),
    );

    assert.deepEqual(saysFuse, []);
  });

  it('writes "Wordbook" with a capital W: it is a name (GLOSSARY: Wordbook)', () => {
    const lowercaseWordbook = strings(en, "").filter(([, text]) =>
      /\bwordbook\b/.test(text),
    );

    assert.deepEqual(lowercaseWordbook, []);
  });
});
