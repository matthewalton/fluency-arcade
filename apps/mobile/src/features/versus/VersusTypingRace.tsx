import { seatName } from "@fluency-arcade/core/features/versus/seatName";
import {
  otherSeat,
  type RoomSnapshot,
  type Seat,
  sincePlayed,
} from "@fluency-arcade/core/features/versus/versus";
import { raceScore } from "@fluency-arcade/core/game/minigames/typing-race/race";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { DuelFrame } from "@/features/duel/DuelFrame";
import { FuseBar } from "@/features/duel/FuseBar";
import { RaceBoard } from "@/game/minigames/typing-race/RaceBoard";

import type { RoomCalls } from "./useVersusRoom";
import { useVersusTypingRace } from "./useVersusTypingRace";
import { VersusOverBar } from "./VersusOverBar";
import { VersusRaceHud } from "./VersusRaceHud";
import { VersusRaceOver } from "./VersusRaceOver";

const NO_PROGRESS = { finished: 0, right: 0 };

/**
 * A versus Typing race, as the web's: solo's board with both seats' words
 * right and progress lanes over the time bar, the rival's mark in the text;
 * at game over, both players' results and REMATCH. BACK (MENU) leaves the room.
 */
export function VersusTypingRace({
  snapshot,
  seat,
  pack,
  room,
  onMenu,
}: {
  snapshot: RoomSnapshot;
  seat: Seat;
  pack: LanguagePack;
  room: RoomCalls;
  onMenu: () => void;
}) {
  const t = useTranslations();
  const { state, secondsLeft, lit, pieces, over, type, enter } =
    useVersusTypingRace(snapshot, seat, pack, room);
  const rival = otherSeat(seat);
  const rivalName = seatName(snapshot, rival, t);
  const race = snapshot.rounds.at(0)?.race;
  const rivalProgress = race?.progress[rival] ?? NO_PROGRESS;
  const [seenChanges] = useState(snapshot.settingsChanges);

  return (
    <DuelFrame name={t("modes.typing-race")} onBack={onMenu}>
      <VersusRaceHud
        // Your own count is judged here as you type, by the server's rule; the rival's comes from the server.
        you={over && race ? race.progress[seat] : raceScore(state)}
        rival={rivalProgress}
        rivalName={rivalName}
        secondsLeft={over ? 0 : secondsLeft}
      />
      <View style={styles.timeBar}>
        <FuseBar lit={lit} />
      </View>
      {over ? (
        <>
          <VersusRaceOver
            snapshot={snapshot}
            seat={seat}
            pack={pack}
            pieces={pieces}
            race={race}
          />
          <VersusOverBar
            snapshot={snapshot}
            seat={seat}
            rematch={room.rematch}
            changed={sincePlayed(snapshot, seenChanges)}
            onMenu={onMenu}
          />
        </>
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
    </DuelFrame>
  );
}

const styles = StyleSheet.create({
  timeBar: { alignItems: "center", paddingBottom: 6 },
});
