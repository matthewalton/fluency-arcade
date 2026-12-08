import { CROSS_ROWS, TICK_ROWS } from "@fluency-arcade/core/config/pixelArt";
import type { WordbiesState } from "@fluency-arcade/core/features/wordbies/wordbies";
import {
  gotThrough,
  knockedOut,
} from "@fluency-arcade/core/features/wordbies/wordbiesRecord";
import type { PlayedRound } from "@fluency-arcade/core/game/types";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { PixelArt } from "@/components/ui/PixelArt";
import { colors, fonts } from "@/theme/theme";

/** KNOCKED OUT's fold marks: closed, pointing at the heading, and open, pointing down. */
const FOLD_CLOSED = ["100", "110", "111", "110", "100"] as const;
const FOLD_OPEN = ["11111", "01110", "00100"] as const;

/** Words, each with its answer beside `mark` (the review list's tick or cross). */
function WordRows({
  rounds,
  mark,
  markColor,
}: {
  rounds: PlayedRound[];
  mark: readonly string[];
  markColor: string;
}) {
  return (
    <>
      {/* Index keys: the list is fixed at game over. */}
      {rounds.map(({ round }, i) => (
        <View key={i} style={styles.row}>
          <LangText t={round.prompt} style={styles.asked} />
          <View style={styles.line}>
            <View style={styles.icon}>
              <PixelArt rows={mark} px={2} color={markColor} />
            </View>
            <LangText t={round.reveal} style={styles.answer} />
          </View>
        </View>
      ))}
    </>
  );
}

/** The words that reached Stik, then the ones knocked out, folded until the player opens them. */
export function WordbiesReview({ state }: { state: WordbiesState }) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const misses = gotThrough(state);
  const knocked = knockedOut(state);

  return (
    <View>
      <Text accessibilityRole="header" style={styles.heading}>
        {t("wordbies.gotThrough", { n: misses.length })}
      </Text>
      <WordRows rounds={misses} mark={CROSS_ROWS} markColor={colors.wrongInk} />
      {knocked.length > 0 && (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            onPress={() => setOpen(!open)}
            style={styles.fold}
          >
            <PixelArt
              rows={open ? FOLD_OPEN : FOLD_CLOSED}
              px={2}
              color={colors.playerInk}
            />
            <Text style={[styles.heading, styles.foldHeading]}>
              {t("wordbies.knockedOut", { n: knocked.length })}
            </Text>
          </Pressable>
          {open && (
            <WordRows
              rounds={knocked}
              mark={TICK_ROWS}
              markColor={colors.playerInk}
            />
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  heading: {
    marginBottom: 4,
    fontFamily: fonts.pixelBold,
    fontSize: 14,
    letterSpacing: 2,
    color: colors.muted,
  },
  foldHeading: { marginBottom: 0 },
  fold: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 44,
    marginTop: 14,
  },
  row: {
    gap: 4,
    paddingVertical: 12,
    borderTopWidth: 4,
    borderColor: colors.track,
  },
  // What was asked lines up with the answer beside the mark.
  asked: { paddingLeft: 22, fontSize: 17, lineHeight: 22, color: colors.muted },
  line: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  icon: { paddingTop: 8 },
  answer: {
    flex: 1,
    fontFamily: fonts.words,
    fontSize: 22,
    lineHeight: 29,
    color: colors.ink,
  },
});
