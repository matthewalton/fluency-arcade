import type { ReactNode } from "react";

import type { VersusBandView } from "@/features/versus/versusBand";
import type { DuelState } from "@/game/duel";
import { VersusPairsGrid } from "@/game/minigames/matching-pairs/VersusPairsGrid";
import type { Minigame } from "@/game/types";
import type { LanguagePack } from "@/packs/types";

import { PromptBoard } from "../duel/PromptBoard";
import { VersusBand } from "./VersusBand.tsx";

import styles from "../duel/game.module.css";

/** Versus starts a Listening round's fuse by the server's clock, not by this browser's speech. */
const byServerClock = () => {};

/**
 * A versus duel's board under the HUD: the prompt with the versus band over
 * it and the controls strip under it, or, while a round is on, the minigame's
 * own play area with the band in its outcome's place (as `DuelBoard` does for
 * solo), or the shared Matching pairs board's tiles under its fuse. The countdown and
 * game over always take the prompt board.
 */
export function VersusBoard({
  state,
  pack,
  minigame,
  fuseLit,
  locked,
  board,
  rivalName,
  band,
  onSubmit,
  onSpoken = byServerClock,
  gameOverPanel,
  overBar,
}: {
  state: DuelState;
  pack: LanguagePack;
  minigame: Minigame;
  fuseLit: number;
  locked: boolean;
  /** A shared Matching pairs board: each player's claimed tiles, and the lockout's pips still lit. */
  board: { mine: readonly string[]; theirs: readonly string[]; pips: number };
  rivalName: string;
  band: VersusBandView | null;
  /** Settles once the server has replied to the answer, or the send failed. */
  onSubmit: (answer: string) => Promise<void>;
  /** A bot game: Listening's word has been said once, so its fuse starts. A room starts it by the server's clock. */
  onSpoken?: () => void;
  gameOverPanel: ReactNode;
  overBar: ReactNode;
}) {
  const { phase } = state;
  const send = (answer: string) => void onSubmit(answer);

  if (minigame.PlayArea && (phase === "playing" || phase === "resolving")) {
    return (
      <minigame.PlayArea
        state={state}
        pack={pack}
        fuseLit={fuseLit}
        onSubmit={send}
        onSpoken={onSpoken}
        locked={locked}
        band={band}
      />
    );
  }

  // Matching pairs' tiles sit on the board under its fuse, with no strip; a new board starts with fresh picks.
  const grid = state.round.tiles && phase !== "gameOver" && (
    <VersusPairsGrid
      key={state.round.promptId}
      state={state}
      board={board}
      rivalName={rivalName}
      onSubmit={onSubmit}
    />
  );
  const strip =
    phase === "gameOver"
      ? overBar
      : !grid &&
        minigame.Controls && (
          <minigame.Controls
            pack={pack}
            round={state.round}
            phase={phase}
            outcome={state.outcome}
            onSubmit={send}
            locked={locked}
          />
        );

  return (
    <>
      <PromptBoard
        state={state}
        pack={pack}
        fuseLit={fuseLit}
        onStart={() => {}}
        band={<VersusBand state={state} pack={pack} band={band} />}
        gameOverPanel={gameOverPanel}
        grid={grid || undefined}
      />
      {strip && <div className={styles.controlStrip}>{strip}</div>}
    </>
  );
}
