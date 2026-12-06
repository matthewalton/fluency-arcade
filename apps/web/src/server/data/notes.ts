import type { WordNote } from "@fluency-arcade/core/packs/types";

import "server-only";

/**
 * Each pack's word notes (`packages/core/src/packs/<pack>/notes.json`), a pack with none
 * left out. A pack that adds notes adds its line here. Loaded on the server
 * with Stik's tip, never in the pack shell the browser downloads. The JSON is
 * cast, not parsed: `pnpm check:packs` validates it, as for the registry.
 */
const NOTES: Partial<Record<string, () => Promise<WordNote[]>>> = {
  "en-ko": async () =>
    (
      await import("@fluency-arcade/core/packs/en-ko/notes.json", {
        with: { type: "json" },
      })
    ).default,
  "es-en": async () =>
    (
      await import("@fluency-arcade/core/packs/es-en/notes.json", {
        with: { type: "json" },
      })
    ).default,
  "fr-en": async () =>
    (
      await import("@fluency-arcade/core/packs/fr-en/notes.json", {
        with: { type: "json" },
      })
    ).default,
  "ja-en": async () =>
    (
      await import("@fluency-arcade/core/packs/ja-en/notes.json", {
        with: { type: "json" },
      })
    ).default,
  "ko-en": async () =>
    (
      await import("@fluency-arcade/core/packs/ko-en/notes.json", {
        with: { type: "json" },
      })
    ).default,
  "pl-en": async () =>
    (
      await import("@fluency-arcade/core/packs/pl-en/notes.json", {
        with: { type: "json" },
      })
    ).default,
  "zh-en": async () =>
    (
      await import("@fluency-arcade/core/packs/zh-en/notes.json", {
        with: { type: "json" },
      })
    ).default,
};

/** A pack's word notes by item id; empty for a pack with none (or no such pack). */
export async function readWordNotes(
  packId: string,
): Promise<ReadonlyMap<string, string>> {
  // Own keys only, so an id such as "toString" finds no notes.
  const load = Object.hasOwn(NOTES, packId) ? NOTES[packId] : undefined;
  const notes = (await load?.()) ?? [];

  return new Map(notes.map((n) => [n.itemId, n.note]));
}
