import type { DuelState } from "@/game/duel";
import type { Minigame } from "@/game/types";
import type { LanguagePack } from "@/packs/types";
import styles from "./game.module.css";
import { PromptBoard } from "./PromptBoard";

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
}: {
  state: DuelState;
  pack: LanguagePack;
  minigame: Minigame;
  fuseLit: number;
  onStart: () => void;
  onSubmit: (answer: string, itemId?: string) => void;
}) {
  const prompt = <PromptBoard state={state} pack={pack} fuseLit={fuseLit} onStart={onStart} />;

  if (minigame.PlayArea) {
    // No strip until the first round: the board holds START and the countdown alone.
    const waiting = state.phase === "idle" || state.phase === "countdown";
    return waiting ? prompt : <minigame.PlayArea state={state} pack={pack} fuseLit={fuseLit} onSubmit={onSubmit} />;
  }

  const controls = (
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
  if (state.round.board) {
    return <PromptBoard state={state} pack={pack} fuseLit={fuseLit} onStart={onStart} grid={controls} />;
  }
  return (
    <>
      {prompt}
      <div className={styles.controlStrip}>{controls}</div>
    </>
  );
}
