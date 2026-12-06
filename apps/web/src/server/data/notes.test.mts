/**
 * A pack that adds word notes (`notes.json`) adds its loader in `notes.ts`:
 * these check none is missing. The loaders are server-only code, which a
 * test can't import, so their source is read as text.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const PACKS_DIR = dirname(
  fileURLToPath(import.meta.resolve("@fluency-arcade/core/packs/index")),
);
const LOADERS = readFileSync(join(import.meta.dirname, "notes.ts"), "utf8");
const packsWithNotes = readdirSync(PACKS_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .filter((id) => existsSync(join(PACKS_DIR, id, "notes.json")));

test("finds the packs with word notes", () => {
  assert.ok(packsWithNotes.includes("ko-en"));
});

for (const id of packsWithNotes) {
  test(`${id}'s word notes have a loader`, () => {
    // The entry itself, not the pack's id elsewhere, as in a comment.
    assert.ok(LOADERS.includes(`"${id}": async`));
  });
}
