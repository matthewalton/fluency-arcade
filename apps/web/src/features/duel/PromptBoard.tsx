import { FUSE_SEGMENTS } from "@fluency-arcade/core/config/game";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { FeedbackBand } from "./FeedbackBand";
import { FuseBar } from "./FuseBar";
import { ReadyStart } from "./ReadyStart";
import { RoundPrompt } from "./RoundPrompt";

import styles from "./game.module.css";

/**
 * The middle of the board: START on the ready screen, then the countdown,
 * then the prompt, its fuse, the feedback band over it, and game over.
 */
export function PromptBoard({
  state,
  pack,
  fuseLit,
  onStart,
  band,
  gameOverPanel,
  grid,
}: {
  state: DuelState;
  pack: PackShell;
  fuseLit: number;
  onStart: () => void;
  /** Versus: its own feedback band in place of the solo one. */
  band?: ReactNode;
  /** Versus: its game over, over the board. Solo's takes the board's place instead. */
  gameOverPanel?: ReactNode;
  /** Matching pairs: the tiles, shown under the board's fuse in place of the prompt. */
  grid?: ReactNode;
}) {
  const t = useTranslations();

  const { round, phase } = state;
  // Matching pairs: solo's board, or a versus board's tiles.
  const onBoard = round.board != null || round.tiles != null;
  const waiting = phase === "idle" || phase === "countdown";
  const fuseActive = phase === "playing" || phase === "resolving";

  return (
    <div className={`${styles.promptArea} ${onBoard ? styles.boardArea : ""}`}>
      {phase === "idle" && <ReadyStart onStart={onStart} />}

      <div className={styles.countdownLive} role="status" aria-live="assertive">
        {phase === "countdown" && (
          <span
            key={state.count}
            className={state.count > 0 ? styles.countNumber : styles.countGo}
          >
            {state.count > 0 ? state.count : t("countdownGo")}
          </span>
        )}
      </div>

      {/* Matching pairs: the board's fuse is there from the ready screen on, full and unlit. */}
      {waiting && onBoard && (
        <FuseBar lit={FUSE_SEGMENTS} active={false} edge />
      )}

      {!waiting && (
        <>
          {onBoard ? (
            // Matching pairs: the board's fuse along the top, then the tiles, in place of a prompt.
            <>
              <FuseBar
                lit={fuseActive ? fuseLit : FUSE_SEGMENTS}
                active={fuseActive}
                edge
              />
              <div className={styles.matchArea}>{grid}</div>
            </>
          ) : (
            <RoundPrompt
              state={state}
              fuseLit={fuseLit}
              fuseActive={fuseActive}
            />
          )}
        </>
      )}

      {band !== undefined ? band : <FeedbackBand state={state} pack={pack} />}

      {phase === "gameOver" && gameOverPanel}
    </div>
  );
}
