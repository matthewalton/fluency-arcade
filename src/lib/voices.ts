/**
 * Listening's voice and card: plain functions with no browser calls, so they
 * can be tested with `node --test`. `SpeechSynthesisVoice` fits `VoiceLike`.
 */

import type { MinigameId } from "../game/minigames/ids.ts";

interface VoiceLike {
  /** A BCP 47 tag such as "es-ES"; some browsers write "es_ES". */
  lang: string;
  /** Installed on the device rather than spoken by an online service. */
  localService: boolean;
}

const LISTENING_ID: MinigameId = "listening";

const tagOf = (lang: string) => lang.replace(/_/g, "-").toLowerCase();
const primaryOf = (tag: string) => tag.split("-")[0];

/**
 * The voice that speaks the pack's target language (its `code`): an exact tag
 * first, else the same language in any region, a voice on the device before
 * an online one. Null when no voice speaks it.
 */
export function voiceFor<V extends VoiceLike>(
  voices: readonly V[],
  code: string,
): V | null {
  const wanted = tagOf(code);
  const speaks = voices.filter(
    (v) => primaryOf(tagOf(v.lang)) === primaryOf(wanted),
  );
  const rank = (v: V) =>
    (tagOf(v.lang) === wanted ? 0 : 2) + (v.localService ? 0 : 1);

  return speaks.toSorted((a, b) => rank(a) - rank(b)).at(0) ?? null;
}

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
