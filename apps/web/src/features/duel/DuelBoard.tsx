import type { DuelState } from "@fluency-arcade/core/game/duel";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";

import type { Minigame } from "@/game/types";

import { PromptBoard } from "./PromptBoard";

import styles from "./game.module.css";

/**
 * A solo duel's board under the header, from the ready screen to the last
 * round: the prompt over the controls strip, or the minigame's own play area.
 */
export function DuelBoard({
  state,
  pack,
  minigame,
  fuseLit,
  onStart,
  onSubmit,
  onSpoken,
}: {
  state: DuelState;
  pack: LanguagePack;
  minigame: Minigame;
  fuseLit: number;
  onStart: () => void;
  onSubmit: (answer: string, itemId?: string) => void;
  onSpoken: () => void;
}) {
  // No strip until a play area's first round: the board holds START and the countdown alone.
  const waiting = state.phase === "idle" || state.phase === "countdown";
  // A Gauntlet run deals its first round's game after START, so its ready
  // screen and countdown have no controls to show yet.
  const noControls = waiting && state.gauntlet != null;

  if (minigame.PlayArea && !waiting) {
    return (
      <minigame.PlayArea
        state={state}
        pack={pack}
        fuseLit={fuseLit}
        onSubmit={onSubmit}
        onSpoken={onSpoken}
      />
    );
  }

  const controls = !noControls && minigame.Controls && (
    <minigame.Controls
      pack={pack}
      round={state.round}
      animating={state.animating}
      phase={state.phase}
      outcome={state.outcome}
      onSubmit={onSubmit}
    />
  );
  // Matching pairs' tiles sit on the board under its fuse, with no strip.
  const onBoard = state.round.board != null;

  return (
    <>
      <PromptBoard
        state={state}
        pack={pack}
        fuseLit={fuseLit}
        onStart={onStart}
        grid={onBoard ? controls : undefined}
      />
      {!onBoard && controls && (
        <div className={styles.controlStrip}>{controls}</div>
      )}
    </>
  );
}
