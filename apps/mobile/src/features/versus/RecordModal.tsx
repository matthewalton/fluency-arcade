import { HEART_ROWS } from "@fluency-arcade/core/config/pixelArt";
import type {
  RecentMatch,
  VersusRecord,
} from "@fluency-arcade/core/features/versus/versusRecord";
import { dateText } from "@fluency-arcade/core/lib/dayText";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLocale, useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { BORDER, colors, fonts } from "@/theme/theme";

import { RecordTotals } from "./RecordTotals";

/**
 * The whole versus record, as the web's FULL RECORD dialog at phone width (a
 * sheet from the bottom): the totals, head-to-head against rival accounts
 * and the recent matches. × or the device's back closes it.
 */
export function RecordModal({
  record,
  onClose,
}: {
  record: VersusRecord;
  onClose: () => void;
}) {
  const t = useTranslations();

  return (
    <Modal transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet} accessibilityViewIsModal>
          <View style={styles.head}>
            <Text accessibilityRole="header" style={styles.title}>
              {t("versusRecord.title")}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("title.close")}
              onPress={onClose}
              style={styles.close}
            >
              <Text style={styles.closeMark}>×</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.body}>
            <RecordTotals record={record} />
            <Text accessibilityRole="header" style={styles.heading}>
              {t("versusRecord.headToHead")}
            </Text>
            {record.headToHead.length === 0 ? (
              <Text style={styles.sentence}>
                {t("versusRecord.headToHeadNone")}
              </Text>
            ) : (
              record.headToHead.map((h, i) => (
                // Fixed while the sheet is open, so the index is a stable key.
                <View key={i} style={[styles.row, i > 0 && styles.rowRule]}>
                  <Text numberOfLines={1} style={styles.name}>
                    {h.name.toUpperCase()}
                  </Text>
                  <Text style={styles.small}>
                    {t("versusRecord.wonLost", { won: h.won, lost: h.lost })}
                  </Text>
                </View>
              ))
            )}
            <Text accessibilityRole="header" style={styles.heading}>
              {t("versusRecord.recent")}
            </Text>
            {record.recent.map((m, i) => (
              // Fixed while the sheet is open, so the index is a stable key.
              <MatchRow key={i} match={m} ruled={i > 0} />
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

/** One recent match: result, rival, minigame, hearts left and date. */
function MatchRow({ match, ruled }: { match: RecentMatch; ruled: boolean }) {
  const t = useTranslations();
  const lang = useLocale();
  const hearts = { mine: match.hearts, theirs: match.rivalHearts };

  return (
    <View style={[styles.row, ruled && styles.rowRule]}>
      <Text
        style={[
          styles.result,
          match.won ? styles.won : match.drawn ? styles.drawn : styles.lost,
        ]}
      >
        {match.won
          ? t("versusRecord.won")
          : match.drawn
            ? t("versusRecord.draw")
            : t("versusRecord.lost")}
      </Text>
      <View style={styles.match}>
        <Text numberOfLines={1} style={styles.name}>
          {(match.rival ?? t("versus.guest")).toUpperCase()}
        </Text>
        <Text style={styles.small}>
          {t(`modes.${match.minigame}`).toUpperCase()}
          {match.reason === "left" &&
            ` · ${match.won ? t("versusRecord.rivalLeft") : t("versusRecord.youLeft")}`}
        </Text>
      </View>
      <View
        accessible
        accessibilityLabel={t("versusRecord.heartsAria", hearts)}
        style={styles.hearts}
      >
        <PixelArt rows={HEART_ROWS} px={2} color={colors.rivalInk} />
        <Text style={styles.heartsText}>
          {t("versusRecord.hearts", hearts)}
        </Text>
      </View>
      <Text style={styles.small}>{dateText(match.endedAt, lang, t)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(42, 36, 64, 0.8)",
  },
  // The web's phone sheet: full width, a gold top edge, no shadow.
  sheet: {
    maxHeight: "90%",
    backgroundColor: colors.board,
    borderTopWidth: BORDER,
    borderColor: colors.accent,
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingLeft: 16,
  },
  title: {
    fontFamily: fonts.pixelBold,
    fontSize: 24,
    letterSpacing: 2,
    color: colors.ink,
  },
  // The web sheet's boxed ×: a square with the 4px ink edge.
  close: {
    alignItems: "center",
    justifyContent: "center",
    width: 40,
    height: 40,
    margin: 12,
    borderWidth: BORDER,
    borderColor: colors.ink,
  },
  closeMark: { fontFamily: fonts.pixelBold, fontSize: 24, color: colors.ink },
  body: { gap: 10, paddingHorizontal: 16, paddingBottom: 32 },
  heading: {
    paddingTop: 16,
    marginTop: 10,
    fontFamily: fonts.pixel,
    fontSize: 14,
    letterSpacing: 2,
    color: colors.muted,
    borderTopWidth: BORDER,
    borderColor: colors.track,
  },
  sentence: { fontFamily: fonts.words, fontSize: 18, color: colors.softInk },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 44,
    paddingVertical: 6,
  },
  rowRule: { borderTopWidth: 2, borderColor: colors.track },
  name: {
    flexShrink: 1,
    flexGrow: 1,
    fontFamily: fonts.pixel,
    fontSize: 16,
    letterSpacing: 1,
    color: colors.ink,
  },
  small: { fontFamily: fonts.pixel, fontSize: 13, color: colors.muted },
  match: { flex: 1, gap: 2 },
  result: {
    minWidth: 58,
    paddingVertical: 2,
    paddingHorizontal: 6,
    fontFamily: fonts.pixel,
    fontSize: 13,
    letterSpacing: 1,
    textAlign: "center",
    color: colors.white,
  },
  won: { backgroundColor: colors.playerInk },
  lost: { backgroundColor: colors.rivalInk },
  drawn: { backgroundColor: colors.muted },
  hearts: { flexDirection: "row", alignItems: "center", gap: 6 },
  heartsText: { fontFamily: fonts.pixelBold, fontSize: 16, color: colors.ink },
});
