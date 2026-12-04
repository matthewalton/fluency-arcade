"use client";

import { useState, useSyncExternalStore } from "react";

import { FuseBar } from "@/features/duel/FuseBar";
import { NamePlate } from "@/features/duel/NamePlate";
import { raceScore } from "@/game/minigames/typing-race/race";
import { RaceBoard } from "@/game/minigames/typing-race/RaceBoard";
import { strings } from "@/i18n/strings";
import type { LanguagePack } from "@/packs/types";

import { seatName } from "./seatName";
import type { DuelCalls } from "./useVersusRace";
import { type RaceCalls, useVersusTypingRace } from "./useVersusTypingRace";
import { otherSeat, type RoomSnapshot, type Seat, sincePlayed } from "./versus";
import { VersusModeBar } from "./VersusModeBar";
import { VersusOverBar } from "./VersusOverBar";
import { VersusRaceHud } from "./VersusRaceHud";
import { VersusRaceOver } from "./VersusRaceOver";
import { isStrangerSeat } from "./versusSeat";

import r from "@/game/minigames/typing-race/race.module.css";

import styles from "../duel/game.module.css";

const noSubscribe = () => () => {};

/**
 * A versus Typing race (board TrVsDesk): the solo board A with both seats'
 * words right and progress lanes under the bar, the rival's mark in the
 * text; at game over, both players' results and REMATCH.
 */
export function VersusTypingRace({
  snapshot,
  seat,
  pack,
  room,
}: {
  snapshot: RoomSnapshot;
  seat: Seat;
  pack: LanguagePack;
  room: DuelCalls & RaceCalls;
}) {
  const { state, secondsLeft, lit, pieces, over, type, enter } =
    useVersusTypingRace(snapshot, seat, pack, room);
  const rival = otherSeat(seat);
  const rivalName = seatName(snapshot, rival);
  const race = snapshot.rounds.at(0)?.race;
  const rivalProgress = race?.progress[rival] ?? { finished: 0, right: 0 };
  // The match's own game counts: PLAYER 1 may change the room's for the rematch at game over.
  const [seenChanges] = useState(snapshot.settingsChanges);
  // A room FIND OPPONENT paired never shows its code: there is nobody else to invite.
  const stranger = useSyncExternalStore(
    noSubscribe,
    () => isStrangerSeat(snapshot.code),
    () => false,
  );

  return (
    <main className={`${styles.screen} ${r.screen}`}>
      <VersusModeBar
        code={stranger ? null : snapshot.code}
        leave={room.leave}
      />
      <div className={`${styles.board} ${r.board}`}>
        <NamePlate name={strings.modes["typing-race"].toUpperCase()} />
        <VersusRaceHud
          // Your own count is judged here as you type, by the server's rule; the rival's comes from the server.
          you={over && race ? race.progress[seat] : raceScore(state)}
          rival={rivalProgress}
          rivalName={rivalName}
          secondsLeft={over ? 0 : secondsLeft}
        />
        <FuseBar lit={lit} active={!over} className={r.timeBar} />
        {over ? (
          <VersusRaceOver
            snapshot={snapshot}
            seat={seat}
            pack={pack}
            pieces={pieces}
            race={race}
            onChange={room.changeSettings}
          />
        ) : (
          <RaceBoard
            state={state}
            pack={pack}
            text={snapshot.raceText}
            onType={type}
            onEnter={enter}
            rivalAt={rivalProgress.finished}
          />
        )}
        {over && (
          <div className={styles.controlStrip}>
            <VersusOverBar
              snapshot={snapshot}
              seat={seat}
              rematch={room.rematch}
              changed={sincePlayed(snapshot, seenChanges)}
              leave={room.leave}
            />
          </div>
        )}
      </div>
    </main>
  );
}
