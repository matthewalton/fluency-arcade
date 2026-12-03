/**
 * Which minigame cards the Single player area shows, and which one it opens
 * on: plain functions, so they can be tested with `node --test`.
 */
import type { MinigameId } from "../game/minigames/ids.ts";
import { voiceFor, type VoiceLike } from "./voices.ts";

const LISTENING_ID: MinigameId = "listening";

/**
 * The Single player cards: Listening, last in the registry, only once the
 * voices are known (`voices` is null until then) and one speaks the language,
 * so it never shows and then disappears, and no other card moves.
 */
export function singlePlayerCards<M extends { id: string }>(
  minigames: readonly M[],
  voices: readonly VoiceLike[] | null,
  code: string,
): M[] {
  const speaks = voices != null && voiceFor(voices, code) != null;

  return minigames.filter((m) => m.id !== LISTENING_ID || speaks);
}

/** The card the area opens on: the remembered one, or the first when it isn't there. */
export function activeCardIndex(
  cards: readonly { id: string }[],
  id: string,
): number {
  return Math.max(
    0,
    cards.findIndex((m) => m.id === id),
  );
}
