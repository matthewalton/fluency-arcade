"use client";

import {
  type CSSProperties,
  type Dispatch,
  type SetStateAction,
  useState,
} from "react";

import { RULES } from "@/config/game";
import { strings } from "@/i18n/strings";
import { useEscape } from "@/lib/useEscape";

import type { DuelState } from "../duel";
import { pairGiven } from "../versusPairs";
import {
  type PairTileState,
  pairTileState,
  shownTiles,
} from "../versusPairsView";
import { MatchTile } from "./MatchingPairsControls";
import { type PickedTile, pickTile } from "./pickTile";
import { useTileFocus } from "./useTileFocus";

import styles from "@/components/game.module.css";

const MARK_CLASS: Partial<Record<PairTileState, string>> = {
  waiting: styles.matchSelected,
  right: `${styles.matchRight} ${styles.matchLeaving}`,
  wrong: styles.matchWrong,
  dead: styles.matchDead,
};

/** A right pair pops, then leaves its place empty, as solo's does after its hit pause. */
const LEAVE_STYLE = {
  "--leave-ms": `${String(RULES.hitPauseMs)}ms`,
} as CSSProperties;

/** What the player picked and sent on this board; a new board starts afresh (the parent keys this by round). */
interface Picks {
  /** The tile picked first, by key, waiting for its other half. */
  picked: PickedTile | null;
  sent: (readonly [string, string])[];
  /** Sent pairs still waiting for the server's reply. */
  flying: (readonly [string, string])[];
}

const NO_PICKS: Picks = { picked: null, sent: [], flying: [] };

/**
 * Sends a pair. Once the server has replied it shows as locked in or wrong;
 * after a failed send its tiles are free to pick again.
 */
async function sendPair(
  pair: readonly [string, string],
  onSubmit: (answer: string) => Promise<void>,
  setPicks: Dispatch<SetStateAction<Picks>>,
) {
  setPicks((p) => ({
    picked: null,
    sent: [...p.sent, pair],
    flying: [...p.flying, pair],
  }));

  try {
    await onSubmit(pairGiven(...pair));
  } finally {
    setPicks((p) => ({ ...p, flying: p.flying.filter((f) => f !== pair) }));
  }
}

/**
 * A versus Matching pairs board: this player's own copy of the round's tiles.
 * Each pair goes to the server as its own answer; while it waits, every other
 * tile stays pickable. Pairs locked in leave the board, a wrong pair puts the
 * player out, and the result shows the board's pairs side by side.
 */
export function VersusPairsGrid({
  state: { round, phase },
  own,
  out,
  pairs,
  onSubmit,
}: {
  state: Pick<DuelState, "round" | "phase">;
  /** Keys of this seat's tiles the server locked in. */
  own: readonly string[];
  out: boolean;
  /** The board's pairs, once the round's result is in. */
  pairs: readonly (readonly [string, string])[] | undefined;
  /** Settles once the server has replied to the pair, or the send failed. */
  onSubmit: (answer: string) => Promise<void>;
}) {
  const [{ picked, sent, flying }, setPicks] = useState<Picks>(NO_PICKS);
  // Pairs locked in before this board showed (a reload): gaps from the start, not leaving again.
  const [seenOwn] = useState(own);
  const ended = pairs !== undefined;
  const live = phase === "playing" && !out && !ended;
  const gridRef = useTileFocus(phase, round.tiles, own);
  const board = { own, seenOwn, sent, flying, out, ended };

  useEscape(() => setPicks((p) => ({ ...p, picked: null })), {
    enabled: live && picked !== null,
    inner: true,
  });

  const pick = (key: string, side: PickedTile["side"]) => {
    if (!live || pairTileState(board, key) !== "free") {
      return;
    }

    const result = pickTile(picked, key, side);

    if (result.kind === "pick") {
      setPicks((p) => ({ ...p, picked: result.picked }));

      return;
    }

    const pair = [result.wordItem, result.meaningItem] as const;

    void sendPair(pair, onSubmit, setPicks);
  };

  return (
    <div
      ref={gridRef}
      className={styles.matchGrid}
      style={LEAVE_STYLE}
      role="group"
      aria-label={strings.matchBoardLabel}
    >
      {shownTiles(round.tiles ?? [], pairs).map(({ key, side, text }) => {
        const state = pairTileState(board, key);

        if (state === "gone") {
          return (
            <span key={key} className={styles.matchGap} aria-hidden="true" />
          );
        }

        return (
          <MatchTile
            key={key}
            text={text}
            mark={MARK_CLASS[state] ?? ""}
            selected={picked?.itemId === key}
            pickable={live && state === "free"}
            onPick={() => pick(key, side)}
          />
        );
      })}
    </div>
  );
}
