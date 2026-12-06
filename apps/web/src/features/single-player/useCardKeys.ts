import { DIFFICULTIES, GAUNTLET_MODES } from "@fluency-arcade/core/config/game";
import { useEffect, useEffectEvent } from "react";

import { DESKTOP_QUERY } from "@/config/layout";
import { cardArrowMove } from "@/features/single-player/singlePlayerCards";
import type { SoloSettings } from "@/features/single-player/soloSettings";
import { keyOwnedElsewhere, numberKey } from "@/lib/keys";

import { GAUNTLET_ID, type SoloCard } from "./soloCards";

/** Controls that handle the arrow keys themselves (a Radix group's own arrows), or the Reverse switch. */
const OWNS_ARROWS = '[data-radix-collection-item], [role="switch"]';

/**
 * The Single player cards' keys, on the whole page: the arrow keys follow
 * the layout (`cardArrowMove`: ↑ ↓ along the desktop's side list and ← → for
 * its difficulty, ← → along the carousel), the number keys pick a card, and
 * Enter plays (unless a control has focus, which handles Enter itself). Keys
 * that belong to something else (`keyOwnedElsewhere`) are left alone; off
 * while `enabled` is false.
 */
export function useCardKeys({
  enabled,
  active,
  count,
  settings: { difficulty, setDifficulty, gauntletMode, setGauntletMode },
  step,
  pick,
  onPlay,
}: {
  enabled: boolean;
  /** The active card. */
  active: SoloCard;
  /** How many cards there are. */
  count: number;
  settings: SoloSettings;
  step: (delta: 1 | -1) => void;
  pick: (index: number) => void;
  onPlay: (id: string) => void;
}) {
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    const target = e.target instanceof Element ? e.target : null;

    if (keyOwnedElsewhere(e)) {
      return;
    }

    const move = target?.closest(OWNS_ARROWS)
      ? undefined
      : cardArrowMove(e.key, {
          desktop: window.matchMedia(DESKTOP_QUERY).matches,
          usesDifficulty: active.id === GAUNTLET_ID || active.usesDifficulty,
        });
    const n = numberKey(e, count);

    if (move) {
      e.preventDefault();

      if ("card" in move) {
        step(move.card);
      } else if (active.id === GAUNTLET_ID) {
        // Gauntlet's mode switch takes the difficulty's keys; stops at its ends.
        const i = GAUNTLET_MODES.indexOf(gauntletMode) + move.difficulty;
        const mode = i >= 0 ? GAUNTLET_MODES.at(i) : undefined;

        if (mode) {
          setGauntletMode(mode);
        }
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
