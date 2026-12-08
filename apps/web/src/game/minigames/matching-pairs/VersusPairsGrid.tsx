"use client";

import { pairGiven } from "@fluency-arcade/core/features/versus/versusPairs";
import {
  type PairTileState,
  pairTileState,
} from "@fluency-arcade/core/features/versus/versusPairsView";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import {
  type PickedTile,
  pickTile,
} from "@fluency-arcade/core/game/minigames/shared/pickTile";
import { useTranslations } from "next-intl";
import { type Dispatch, type SetStateAction, useState } from "react";

import { useEscape } from "@/lib/useEscape";

import { useTileFocus } from "../shared/useTileFocus";
import { MatchTile } from "./MatchingPairsControls";

import styles from "@/features/duel/game.module.css";

const MARK_CLASS: Partial<Record<PairTileState, string>> = {
  waiting: styles.matchSelected,
  mine: styles.matchMine,
  theirs: styles.matchTheirs,
  wrong: styles.matchWrong,
  dimmed: styles.matchDead,
  dead: styles.matchDead,
};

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
 * Sends a pair. Once the server has replied its tiles show as claimed, or
 * shake if the pair was wrong; after a failed send they are free to pick again.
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
 * A versus Matching pairs board, shared by both players: the same tiles in
 * the same places. Each pair goes to the server as its own answer; while it
 * waits, every other free tile stays pickable. A claimed pair takes its
 * claimer's colour and is blocked for both, and a wrong pair shakes and holds
 * this player off the board for a moment.
 */
export function VersusPairsGrid({
  state: { round, phase },
  board: { mine, theirs, pips },
  rivalName,
  onSubmit,
}: {
  state: Pick<DuelState, "round" | "phase">;
  /** Each player's claimed tile keys, and the lockout's pips still lit (a wrong pair holds this player off while any are). */
  board: { mine: readonly string[]; theirs: readonly string[]; pips: number };
  rivalName: string;
  /** Settles once the server has replied to the pair, or the send failed. */
  onSubmit: (answer: string) => Promise<void>;
}) {
  const t = useTranslations();

  const [{ picked: pick0, sent, flying }, setPicks] = useState<Picks>(NO_PICKS);
  const lockedOut = pips > 0;
  // The board's result is in: what is left of it goes grey.
  const ended = phase === "resolving";
  const live = phase === "playing" && !lockedOut;
  const board = { mine, theirs, sent, flying, lockedOut, ended };
  // A tile the rival claimed meanwhile is theirs now: no longer picked.
  const picked =
    pick0 && pairTileState(board, pick0.itemId) === "free" ? pick0 : null;
  const gridRef = useTileFocus(phase, round.tiles, theirs);
  const claimedBy: Partial<Record<PairTileState, string>> = {
    mine: t("versus.yourPair"),
    theirs: t("versus.rivalPair", { rival: rivalName }),
  };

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

    void sendPair([result.wordItem, result.meaningItem], onSubmit, setPicks);
  };

  return (
    <div
      ref={gridRef}
      className={`${styles.matchGrid} ${styles.matchShared}`}
      role="group"
      aria-label={t("matchBoardLabel")}
    >
      {(round.tiles ?? []).map(({ key, side, text }) => {
        const state = pairTileState(board, key);

        return (
          <MatchTile
            key={key}
            text={text}
            mark={MARK_CLASS[state] ?? ""}
            selected={picked?.itemId === key}
            pickable={live && state === "free"}
            onPick={() => pick(key, side)}
            claimedBy={claimedBy[state]}
          />
        );
      })}
    </div>
  );
}
