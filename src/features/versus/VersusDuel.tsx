import { useState, useSyncExternalStore } from "react";

import {
  otherSeat,
  type RoomSnapshot,
  type Seat,
  sincePlayed,
} from "@/features/versus/versus";
import { versusBand } from "@/features/versus/versusBand";
import { isStrangerSeat } from "@/features/versus/versusSeat";
import { getVersusMinigame } from "@/game/minigames";
import type { RoundVersusMinigameId } from "@/game/minigames/shared/ids";
import { strings } from "@/i18n/strings";
import type { LanguagePack } from "@/packs/types";

import { NamePlate } from "../duel/NamePlate";
import { seatName } from "./seatName";
import { type DuelCalls, useVersusRace } from "./useVersusRace";
import { VersusBoard } from "./VersusBoard";
import { VersusOver } from "./VersusGameOver";
import { VersusHud } from "./VersusHud";
import { VersusModeBar } from "./VersusModeBar";
import { VersusOverBar } from "./VersusOverBar";

import styles from "../duel/game.module.css";

const noSubscribe = () => () => {};

/** The race: the solo duel board, or the minigame's play area, with the other player's hearts on the right. */
export function VersusDuel({
  snapshot,
  seat,
  pack,
  room,
  minigame,
}: {
  snapshot: RoomSnapshot;
  seat: Seat;
  pack: LanguagePack;
  room: DuelCalls;
  /** The game the match is played in (`snapshot.played`). */
  minigame: RoundVersusMinigameId;
}) {
  const { state, fuseLit, locked, board, onSubmit, lockedOut, pairs } =
    useVersusRace(snapshot, seat, room);
  const rivalName = seatName(snapshot, otherSeat(seat));
  const lost = state.phase === "resolving" && state.outcome?.loser === "you";
  // The match's own game counts: PLAYER 1 may change the room's for the rematch at game over.
  const [seenChanges] = useState(snapshot.settingsChanges);
  // A room FIND OPPONENT paired never shows its code: there is nobody else to invite.
  const stranger = useSyncExternalStore(
    noSubscribe,
    () => isStrangerSeat(snapshot.code),
    () => false,
  );

  return (
    <main className={styles.screen}>
      {lost && (
        <div
          key={state.fxKey}
          className={styles.hurtFlash}
          aria-hidden="true"
        />
      )}
      <VersusModeBar
        code={stranger ? null : snapshot.code}
        leave={room.leave}
      />
      <div className={`${styles.board} ${lost ? styles.boardJolt : ""}`}>
        <NamePlate name={(strings.modes[minigame] ?? minigame).toUpperCase()} />
        <VersusHud state={state} rivalName={rivalName} pairs={pairs} />
        <VersusBoard
          state={state}
          pack={pack}
          minigame={getVersusMinigame(minigame)}
          fuseLit={fuseLit}
          locked={locked}
          board={board}
          rivalName={rivalName}
          band={versusBand({
            phase: state.phase,
            outcome: state.outcome,
            out: lockedOut,
            rivalName,
            board: pairs && { ...pairs, pips: board.pips },
          })}
          onSubmit={onSubmit}
          gameOverPanel={
            <VersusOver
              snapshot={snapshot}
              seat={seat}
              pack={pack}
              onChange={room.changeSettings}
            />
          }
          overBar={
            <VersusOverBar
              snapshot={snapshot}
              seat={seat}
              rematch={room.rematch}
              changed={sincePlayed(snapshot, seenChanges)}
              leave={room.leave}
            />
          }
        />
      </div>
    </main>
  );
}
