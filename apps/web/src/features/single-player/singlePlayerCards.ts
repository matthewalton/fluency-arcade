/**
 * The Single player cards' plain rules: which cards show, which one opens,
 * what the arrow keys do and where focus goes. Plain functions, so they can
 * be tested with `node --test`.
 */
import {
  voiceFor,
  type VoiceLike,
} from "@fluency-arcade/core/features/sound/voices";
import type { MinigameId } from "@fluency-arcade/core/game/minigames/shared/ids";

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

/** What an arrow key does on the Single player cards: move to another card, or change the difficulty. */
type CardMove = { card: 1 | -1 } | { difficulty: 1 | -1 };

/**
 * The arrow keys follow the layout on screen. On a desktop the minigames are
 * a column in the side list, so ↑ ↓ move along it and ← → change the
 * difficulty (→ is harder), for minigames that have one. The phone and tablet
 * carousel runs sideways, so ← → move cards, and ↑ ↓ do nothing: the
 * difficulty lives in SETTINGS there.
 */
export function cardArrowMove(
  key: string,
  { desktop, usesDifficulty }: { desktop: boolean; usesDifficulty: boolean },
): CardMove | undefined {
  const along = desktop
    ? ["ArrowUp", "ArrowDown"]
    : ["ArrowLeft", "ArrowRight"];
  const across = desktop ? ["ArrowLeft", "ArrowRight"] : [];
  const i = along.indexOf(key);

  if (i >= 0) {
    return { card: i === 0 ? -1 : 1 };
  }

  const j = across.indexOf(key);

  if (j >= 0 && usesDifficulty) {
    return { difficulty: j === 0 ? -1 : 1 };
  }

  return undefined;
}

/**
 * Where focus goes when the active card changes: from one minigame button in
 * the side column to the next ("list"), onto the new card's PLAY when the
 * focused control left with the old card (its PLAY, a pressed peeking card)
 * and focus fell to the page body ("play"), or nowhere (null).
 */
export function focusAfterCardChange<E>({
  focused,
  list,
  index,
  body,
}: {
  focused: E | null;
  list: readonly (E | null)[];
  index: number;
  body: E;
}): "list" | "play" | null {
  const target = list[index];

  if (target && focused !== target && focused && list.includes(focused)) {
    return "list";
  }

  return !focused || focused === body ? "play" : null;
}
