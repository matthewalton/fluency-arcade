import { seatName } from "@fluency-arcade/core/features/versus/seatName";
import {
  otherSeat,
  type RoomSnapshot,
  type Seat,
  sincePlayed,
} from "@fluency-arcade/core/features/versus/versus";
import { versusBand } from "@fluency-arcade/core/features/versus/versusBand";
import type { RoundVersusMinigameId } from "@fluency-arcade/core/game/minigames/shared/ids";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useState } from "react";
import { useTranslations } from "use-intl";

import { DuelFrame } from "@/features/duel/DuelFrame";
import { HurtFlash } from "@/features/duel/HurtFlash";
import { useReduceMotion } from "@/lib/useReduceMotion";

import { useVersusDuel } from "./useVersusDuel";
import type { RoomCalls } from "./useVersusRoom";
import { VersusBoard } from "./VersusBoard";
import { VersusHud } from "./VersusHud";
import { VersusOver } from "./VersusOver";
import { VersusOverBar } from "./VersusOverBar";

/**
 * A versus match of rounds, as the web's: the minigame's board or play area
 * under the versus HUD, then game over with REMATCH. BACK (MENU) leaves the
 * room for the hub: before the match is won, that loses it.
 */
export function VersusDuel({
  snapshot,
  seat,
  pack,
  room,
  minigame,
  onMenu,
}: {
  snapshot: RoomSnapshot;
  seat: Seat;
  pack: LanguagePack;
  room: RoomCalls;
  /** The game the match is played in (`snapshot.played`). */
  minigame: RoundVersusMinigameId;
  onMenu: () => void;
}) {
  const t = useTranslations();
  const reduceMotion = useReduceMotion();
  const duel = useVersusDuel(snapshot, seat, room);
  const { state, pairs } = duel;
  const rivalName = seatName(snapshot, otherSeat(seat), t);
  // The match's own settings count: PLAYER 1 may change the room's for the rematch at game over (on the web).
  const [seenChanges] = useState(snapshot.settingsChanges);

  return (
    <>
      <DuelFrame name={t(`modes.${minigame}`)} onBack={onMenu}>
        <VersusHud state={state} rivalName={rivalName} pairs={pairs} />
        {state.phase === "gameOver" ? (
          <>
            <VersusOver snapshot={snapshot} seat={seat} pack={pack} />
            <VersusOverBar
              snapshot={snapshot}
              seat={seat}
              rematch={room.rematch}
              changed={sincePlayed(snapshot, seenChanges)}
              onMenu={onMenu}
            />
          </>
        ) : (
          <VersusBoard
            state={state}
            pack={pack}
            minigame={minigame}
            fuseLit={duel.fuseLit}
            locked={duel.locked}
            board={duel.board}
            rivalName={rivalName}
            band={versusBand(
              {
                phase: state.phase,
                outcome: state.outcome,
                out: duel.lockedOut,
                rivalName,
                board: pairs && { ...pairs, pips: duel.board.pips },
              },
              t,
            )}
            onSubmit={duel.onSubmit}
          />
        )}
      </DuelFrame>
      {state.hurtKey > 0 && !reduceMotion && <HurtFlash key={state.hurtKey} />}
    </>
  );
}
