import type { ReactNode } from "react";

import type { DuelState } from "@/game/duel";
import type { Minigame } from "@/game/types";
import type { VersusBandView } from "@/game/versusBand";
import type { LanguagePack } from "@/packs/types";

import { PromptBoard } from "./PromptBoard";
import { VersusBand } from "./VersusBand";

import styles from "./game.module.css";

/** Versus starts a Listening round's fuse by the server's clock, not by this browser's speech. */
const byServerClock = () => {};

/**
 * A versus duel's board under the HUD: the prompt with the versus band over
 * it and the controls strip under it, or, while a round is on, the minigame's
 * own play area with the band in its outcome's place (as `DuelBoard` does for
 * solo). The countdown and game over always take the prompt board.
 */
export function VersusBoard({
  state,
  pack,
  minigame,
  fuseLit,
  locked,
  band,
  onSubmit,
  gameOverPanel,
  overBar,
}: {
  state: DuelState;
  pack: LanguagePack;
  minigame: Minigame;
  fuseLit: number;
  locked: boolean;
  band: VersusBandView | null;
  onSubmit: (answer: string) => void;
  gameOverPanel: ReactNode;
  overBar: ReactNode;
}) {
  const { phase } = state;

  if (minigame.PlayArea && (phase === "playing" || phase === "resolving")) {
    return (
      <minigame.PlayArea
        state={state}
        pack={pack}
        fuseLit={fuseLit}
        onSubmit={onSubmit}
        onSpoken={byServerClock}
        locked={locked}
        band={band}
      />
    );
  }

  const strip =
    phase === "gameOver"
      ? overBar
      : minigame.Controls && (
          <minigame.Controls
            pack={pack}
            round={state.round}
            phase={phase}
            outcome={state.outcome}
            onSubmit={onSubmit}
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
      />
      {strip && <div className={styles.controlStrip}>{strip}</div>}
    </>
  );
}
