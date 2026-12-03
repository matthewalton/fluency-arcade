import { useEffect, useEffectEvent } from "react";

import { DIFFICULTIES } from "@/config/game";
import { DESKTOP_QUERY } from "@/config/layout";
import type { Minigame } from "@/game/types";
import { numberKey } from "@/lib/keys";
import { cardArrowMove } from "@/lib/singlePlayerCards";
import type { SoloSettings } from "@/lib/soloSettings";

/** Controls that handle the arrow keys themselves (a Radix group's own arrows), or the Reverse switch. */
const OWNS_ARROWS =
  '[data-radix-collection-item], [role="switch"], input, textarea, select';

/**
 * The Single player cards' keys, on the whole page: the arrow keys follow
 * the layout (`cardArrowMove`: ↑ ↓ along the desktop's side list and ← → for
 * its difficulty, ← → along the carousel), the number keys pick a card, and
 * Enter plays (unless a control has focus, which handles Enter itself). Keys
 * a control already used, keys with Alt, Ctrl or Meta held, and keys inside
 * an open menu or dialog are left alone; off while `enabled` is false.
 */
export function useCardKeys({
  enabled,
  active,
  count,
  settings: { difficulty, setDifficulty },
  step,
  pick,
  onPlay,
}: {
  enabled: boolean;
  /** The active card's minigame. */
  active: Minigame;
  /** How many cards there are. */
  count: number;
  settings: SoloSettings;
  step: (delta: 1 | -1) => void;
  pick: (index: number) => void;
  onPlay: (id: string) => void;
}) {
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    const target = e.target instanceof Element ? e.target : null;

    if (
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.defaultPrevented ||
      target?.closest('[role="menu"], [role="dialog"]')
    ) {
      return;
    }

    const move = target?.closest(OWNS_ARROWS)
      ? undefined
      : cardArrowMove(e.key, {
          desktop: window.matchMedia(DESKTOP_QUERY).matches,
          usesDifficulty: active.usesDifficulty,
        });
    const n = numberKey(e, count);

    if (move) {
      e.preventDefault();

      if ("card" in move) {
        step(move.card);
      } else {
        // Stops at the switch's ends.
        const i = DIFFICULTIES.indexOf(difficulty) + move.difficulty;

        if (i >= 0 && i < DIFFICULTIES.length) {
          setDifficulty(DIFFICULTIES[i]);
        }
      }
    } else if (e.key === "Enter" && !target?.closest("button, input, a")) {
      onPlay(active.id);
    } else if (n !== undefined) {
      pick(n - 1);
    }
  });

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const listen = (e: KeyboardEvent) => onKey(e);

    window.addEventListener("keydown", listen);

    return () => window.removeEventListener("keydown", listen);
  }, [enabled]);
}
