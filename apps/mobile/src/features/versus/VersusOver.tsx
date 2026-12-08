import { seatName } from "@fluency-arcade/core/features/versus/seatName";
import {
  otherSeat,
  type RoomSnapshot,
  roundsWon,
  type Seat,
} from "@fluency-arcade/core/features/versus/versus";
import { langText } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { useAnnounce } from "@/lib/useAnnounce";
import { BORDER, colors, fonts } from "@/theme/theme";

import { RoomSettingsLine } from "./RoomSettingsLine";

/**
 * Versus game over, in the board's place, as the web's: who won, with the
 * hearts left (or RIVAL LEFT), the pack's phrase, rounds won by each player,
 * and the NEXT line with the settings the rematch plays.
 */
export function VersusOver({
  snapshot,
  seat,
  pack,
}: {
  snapshot: RoomSnapshot;
  seat: Seat;
  pack: LanguagePack;
}) {
  const t = useTranslations();
  const rival = otherSeat(seat);
  const rivalName = seatName(snapshot, rival, t);
  const won = snapshot.winner === seat;
  const left = snapshot.hearts[seat];
  const rounds = roundsWon(snapshot);
  const phrase = won
    ? (pack.feedback.stageClear ?? pack.feedback.correct)
    : pack.feedback.gameOver;
  const tag =
    won && snapshot.forfeit
      ? t("versus.rivalLeftTag")
      : won
        ? left === 1
          ? t("versus.oneHeartLeft")
          : t("versus.heartsLeft", { n: left })
        : t("versus.rivalWins", { rival: rivalName });
  const title = won ? t("versus.youWin") : t("versus.youLose");

  useAnnounce(`${title}. ${tag}`);

  return (
    <ScrollView contentContainerStyle={styles.over}>
      <Text style={[styles.tag, won ? styles.tagWin : styles.tagLose]}>
        {tag}
      </Text>
      <Text style={styles.title}>{title}</Text>
      {phrase && (
        <LangText
          t={langText(pack.meta.target, phrase)}
          style={styles.phrase}
        />
      )}
      <View style={styles.rounds}>
        <Text style={styles.roundsHeading}>{t("versus.roundsWon")}</Text>
        <View style={styles.roundsRow}>
          <Text style={[styles.who, styles.you]}>{t("you")}</Text>
          <Text style={styles.count}>{rounds[seat]}</Text>
        </View>
        <View style={styles.roundsRow}>
          <Text numberOfLines={1} style={[styles.who, styles.rival]}>
            {rivalName}
          </Text>
          <Text style={styles.count}>{rounds[rival]}</Text>
        </View>
      </View>
      <View style={styles.next}>
        <Text style={styles.nextLabel}>{t("versus.next")}</Text>
        <RoomSettingsLine settings={snapshot} pack={pack} onBoard />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  over: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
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
  title: {
    fontFamily: fonts.pixelBold,
    fontSize: 40,
    letterSpacing: 3,
    color: colors.ink,
  },
  phrase: { fontSize: 22, color: colors.softInk },
  rounds: {
    alignSelf: "stretch",
    gap: 6,
    padding: 12,
    borderWidth: BORDER,
    borderColor: colors.ink,
  },
  roundsHeading: {
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    letterSpacing: 2,
    color: colors.muted,
  },
  roundsRow: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  who: {
    flexShrink: 1,
    fontFamily: fonts.pixelBold,
    fontSize: 18,
    letterSpacing: 1,
  },
  you: { color: colors.playerInk },
  rival: { color: colors.rivalInk },
  count: { fontFamily: fonts.pixelBold, fontSize: 18, color: colors.ink },
  next: { alignItems: "center", gap: 4 },
  nextLabel: {
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    letterSpacing: 2,
    color: colors.muted,
  },
});
