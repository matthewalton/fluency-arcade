import { seatName } from "@fluency-arcade/core/features/versus/seatName";
import {
  otherSeat,
  type RacePlay,
  type RoomSnapshot,
  type Seat,
} from "@fluency-arcade/core/features/versus/versus";
import type { RacePiece } from "@fluency-arcade/core/game/minigames/typing-race/raceText";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { useAnnounce } from "@/lib/useAnnounce";
import { colors, fonts } from "@/theme/theme";

import {
  type RacePlayer,
  RacePlayerMisses,
  RaceResultTable,
} from "./RaceResults";
import { RoomSettingsLine } from "./RoomSettingsLine";

const NO_PROGRESS = { finished: 0, right: 0 };

/** A seat's line at game over, from the race as the server kept it. */
const racePlayer = (
  race: RacePlay | undefined,
  seat: Seat,
  name: string,
  rival: boolean,
): RacePlayer => ({
  id: seat,
  name,
  rival,
  progress: race?.progress[seat] ?? NO_PROGRESS,
  typed: race?.typed?.[seat] ?? [],
});

/**
 * The versus race's game over, as the web's: who won (or DRAW) with both
 * words-right counts (or RIVAL LEFT), each player's words, WPM and
 * accuracy, the NEXT line with the settings the rematch plays, and each
 * player's mistyped words.
 */
export function VersusRaceOver({
  snapshot,
  seat,
  pack,
  pieces,
  race,
}: {
  snapshot: RoomSnapshot;
  seat: Seat;
  pack: LanguagePack;
  pieces: RacePiece[];
  race: RacePlay | undefined;
}) {
  const t = useTranslations();
  const rivalName = seatName(snapshot, otherSeat(seat), t);
  const players = [
    racePlayer(race, seat, t("you"), false),
    racePlayer(race, otherSeat(seat), rivalName, true),
  ];
  const [you, them] = players;
  const won = snapshot.winner === seat;
  const title = snapshot.draw
    ? t("race.draw")
    : won
      ? t("versus.youWin")
      : t("versus.youLose");
  const tag =
    won && snapshot.forfeit
      ? t("versus.rivalLeftTag")
      : t("race.score", {
          mine: you.progress.right,
          theirs: them.progress.right,
        });

  useAnnounce(`${title}. ${tag}`);

  return (
    <ScrollView contentContainerStyle={styles.over}>
      <View style={styles.head}>
        <Text style={styles.title}>{title}</Text>
        <Text
          style={[
            styles.tag,
            !snapshot.draw && (won ? styles.tagWin : styles.tagLose),
          ]}
        >
          {tag}
        </Text>
      </View>
      <RaceResultTable players={players} />
      <View style={styles.next}>
        <Text style={styles.nextLabel}>{t("versus.next")}</Text>
        <RoomSettingsLine settings={snapshot} pack={pack} onBoard />
      </View>
      {players.map((p) => (
        <RacePlayerMisses key={p.id} player={p} pack={pack} pieces={pieces} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  over: { gap: 18, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 20 },
  head: { alignItems: "center", gap: 6 },
  title: {
    fontFamily: fonts.pixelBold,
    fontSize: 40,
    letterSpacing: 3,
    color: colors.ink,
  },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    fontFamily: fonts.pixelBold,
    fontSize: 14,
    letterSpacing: 2,
    color: colors.ink,
  },
  tagWin: { backgroundColor: colors.player },
  tagLose: { backgroundColor: colors.rival },
  next: { alignItems: "center", gap: 4 },
  nextLabel: {
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    letterSpacing: 2,
    color: colors.muted,
  },
});
