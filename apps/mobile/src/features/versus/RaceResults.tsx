import { RACE } from "@fluency-arcade/core/config/game";
import {
  raceMissesOf,
  type RaceProgress,
} from "@fluency-arcade/core/features/versus/versusRace";
import type { RacePiece } from "@fluency-arcade/core/game/minigames/typing-race/raceText";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { RaceReview } from "@/game/minigames/typing-race/RaceReview";
import { BORDER, colors, fonts } from "@/theme/theme";

/** One player's line at a race's game over: YOU or the rival's name, with where they finished. */
export interface RacePlayer {
  /** Tells the players apart: their seat. */
  id: string;
  name: string;
  rival: boolean;
  progress: RaceProgress;
  /** Their finished words as typed. */
  typed: readonly string[];
}

/**
 * Each player's words right, WPM and accuracy, as the web's table. WPM
 * counts whole words right over the one-minute run, as solo scores it;
 * accuracy is right of finished.
 */
export function RaceResultTable({ players }: { players: RacePlayer[] }) {
  const t = useTranslations();

  return (
    <View style={styles.table}>
      <View style={styles.row}>
        <Text style={[styles.cell, styles.nameCell]} />
        <Text style={[styles.cell, styles.heading]}>
          {t("race.wordsRight")}
        </Text>
        <Text style={[styles.cell, styles.heading]}>{t("race.wpm")}</Text>
        <Text style={[styles.cell, styles.heading]}>
          {t("race.accuracyHeading")}
        </Text>
      </View>
      {players.map((player) => {
        const { right, finished } = player.progress;
        const accuracy = finished ? Math.round((right / finished) * 100) : 100;

        return (
          <View key={player.id} style={styles.row}>
            <Text
              numberOfLines={1}
              style={[
                styles.cell,
                styles.nameCell,
                player.rival ? styles.rivalName : styles.youName,
              ]}
            >
              {player.name}
            </Text>
            <Text style={[styles.cell, styles.words]}>{right}</Text>
            <Text style={styles.cell}>
              {Math.round((right * 60_000) / RACE.runMs)}
            </Text>
            <Text style={styles.cell}>
              {t("race.accuracy", { n: accuracy })}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

/** One player's mistyped words, under TO REVIEW and their name. */
export function RacePlayerMisses({
  player,
  pack,
  pieces,
}: {
  player: RacePlayer;
  pack: LanguagePack;
  pieces: RacePiece[];
}) {
  const t = useTranslations();
  const misses = raceMissesOf(pieces, player.typed);
  const heading = `${t("toReview")} · ${player.name}`;

  return misses.length > 0 ? (
    <RaceReview misses={misses} pack={pack} heading={heading} />
  ) : (
    <View>
      <Text accessibilityRole="header" style={styles.reviewHeading}>
        {heading}
      </Text>
      <Text style={styles.noMisses}>{t("race.noMisses")}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  table: {
    alignSelf: "stretch",
    gap: 6,
    padding: 12,
    borderWidth: BORDER,
    borderColor: colors.ink,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  cell: {
    flex: 1,
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    fontVariant: ["tabular-nums"],
    textAlign: "right",
    color: colors.ink,
  },
  nameCell: { flex: 1.4, textAlign: "left", letterSpacing: 1 },
  heading: { fontSize: 11, letterSpacing: 1, color: colors.muted },
  youName: { color: colors.playerInk },
  rivalName: { color: colors.rivalInk },
  words: { fontSize: 20 },
  reviewHeading: {
    fontFamily: fonts.pixelBold,
    fontSize: 14,
    letterSpacing: 2,
    color: colors.muted,
  },
  noMisses: {
    marginTop: 6,
    fontFamily: fonts.pixel,
    fontSize: 15,
    color: colors.softInk,
  },
});
