import { WORDBOOK } from "@fluency-arcade/core/config/game";
import {
  recallPercent,
  whyText,
} from "@fluency-arcade/core/features/wordbook/labelText";
import type { GroupedEntry } from "@fluency-arcade/core/features/wordbook/wordbook";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { colors, fonts } from "@/theme/theme";

import { DottedRule } from "./DottedRule";

/** The web's 8 × 8 clock beside the comes-back line (`clockIcon`). */
const CLOCK_ROWS = [
  "00111100",
  "01000010",
  "10010001",
  "10010001",
  "10011101",
  "10000001",
  "01000010",
  "00111100",
] as const;

const TAG = {
  due: { backgroundColor: colors.wrongInk, color: colors.board },
  learning: { backgroundColor: colors.accent, color: colors.ink },
  new: { backgroundColor: colors.line, color: colors.ink },
  solid: { backgroundColor: colors.playerPale, color: colors.ink },
} as const;

/** The label's tag, the chance the item is answered right today, and when it comes back. */
export function CardLead({
  entry,
  at,
  recall,
}: {
  entry: GroupedEntry;
  at: Date;
  /** Null until the round log's part reads, or for an item with no card. */
  recall: number | null;
}) {
  const t = useTranslations();
  const low = recall !== null && recall < WORDBOOK.recallLowUnder;
  const tag = TAG[entry.label.label];

  return (
    <View style={styles.lead}>
      <Text style={[styles.tag, tag]}>
        {t(`wordbook.labels.${entry.label.label}`)}
      </Text>
      <View accessible>
        <Text style={styles.howWell}>{t("wordbook.card.howWell")}</Text>
        <Text style={[styles.hero, low && styles.low]}>
          {recall === null
            ? t("wordbook.none")
            : t("wordbook.card.percent", { n: recallPercent(recall) })}
        </Text>
        <Text style={styles.chance}>{t("wordbook.card.chance")}</Text>
      </View>
      <DottedRule color={colors.line} style={styles.backRule} />
      <View style={styles.back}>
        <View style={styles.clock}>
          <PixelArt rows={CLOCK_ROWS} px={1.75} color={colors.softInk} />
        </View>
        <Text style={styles.backText}>{whyText(entry.label, at, t)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  lead: { alignItems: "flex-start" },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    fontFamily: fonts.pixelBold,
    fontSize: 12,
    letterSpacing: 2,
    borderWidth: 2,
    borderColor: colors.ink,
  },
  howWell: {
    marginTop: 16,
    fontFamily: fonts.pixelBold,
    fontSize: 12,
    letterSpacing: 3,
    color: colors.muted,
  },
  hero: {
    marginTop: 10,
    fontFamily: fonts.pixelBold,
    fontSize: 48,
    lineHeight: 50,
    color: colors.ink,
  },
  low: { color: colors.wrongInk },
  chance: {
    marginTop: 8,
    fontFamily: fonts.words,
    fontSize: 17,
    lineHeight: 22,
    color: colors.ink,
  },
  // When it comes back: the label's WHY line under a dotted rule.
  backRule: { alignSelf: "stretch", marginTop: 14 },
  back: {
    flexDirection: "row",
    alignItems: "flex-start",
    alignSelf: "stretch",
    gap: 8,
    paddingTop: 12,
  },
  clock: { marginTop: 3 },
  backText: {
    flex: 1,
    fontFamily: fonts.words,
    fontSize: 15,
    lineHeight: 20,
    color: colors.softInk,
  },
});
