import { answerHeight } from "@fluency-arcade/core/features/wordbook/gameRows";
import { secondsText } from "@fluency-arcade/core/features/wordbook/rowText";
import type { HistorySquare } from "@fluency-arcade/core/features/wordbook/wordHistory";
import { dayDateText } from "@fluency-arcade/core/lib/dayText";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useLocale, useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { colors, fonts } from "@/theme/theme";

/** The chart's guide lines, at these answer times. */
const GUIDES_MS = [2000, 3000];

const HEIGHT = 80;
/** A dot's side: five art pixels. */
const DOT = 12;
const PX = DOT / 5;

/** A right answer, the web's: a round pixel dot with an ink edge, filled inside. */
const DOT_EDGE = ["01110", "11111", "11111", "11111", "01110"] as const;
const DOT_FILL = ["00000", "01110", "01110", "01110", "00000"] as const;
const CROSS = ["10001", "01010", "00100", "01010", "10001"] as const;

/**
 * One BY GAME row's answers, oldest on the left, spread evenly across the
 * chart: a right answer's dot as high as its time, misses as ✕ along the top.
 * Each answer is named for screen readers by its day, game and outcome, and a
 * long press shows the same over the chart, since a phone has no hover.
 */
export function DotChart({
  strip,
  way,
}: {
  strip: HistorySquare[];
  /** The row's game and direction, "Word Strike to Korean". */
  way: string;
}) {
  const t = useTranslations();
  const lang = useLocale();
  // The answer held down, whose details show over the chart.
  const [held, setHeld] = useState<number | null>(null);
  const detailOf = (s: HistorySquare) =>
    t("wordbook.card.dotDetail", {
      day: dayDateText(s.at, lang, t),
      way,
      answer:
        s.outcome === "correct" && s.answerMs !== null
          ? t("wordbook.card.dotRight", { time: secondsText(s.answerMs, t) })
          : t(`wordbook.outcomes.${s.outcome}`),
    });
  const xOf = (i: number) =>
    strip.length === 1 ? 50 : (100 * i) / (strip.length - 1);
  const heldSquare = held === null ? undefined : strip.at(held);

  return (
    <View style={styles.chart}>
      <Guides />
      <View style={styles.dots}>
        {strip.map((s, i) => {
          const right = s.outcome === "correct";

          return (
            <Pressable
              // The strip is fixed while shown; two answers can share a time.
              key={i}
              accessibilityLabel={detailOf(s)}
              hitSlop={6}
              onLongPress={() => {
                setHeld(i);
              }}
              onPressOut={() => {
                setHeld(null);
              }}
              style={[
                right ? styles.dot : styles.miss,
                { left: `${String(xOf(i))}%` },
                right && {
                  bottom: `${String(100 * answerHeight(s.answerMs ?? 0))}%`,
                },
              ]}
            >
              <AnswerMark outcome={s.outcome} />
            </Pressable>
          );
        })}
      </View>
      {heldSquare && (
        <View
          pointerEvents="none"
          style={[styles.held, { alignItems: heldAlign(xOf(held ?? 0)) }]}
        >
          <Text style={styles.heldText}>{detailOf(heldSquare)}</Text>
        </View>
      )}
    </View>
  );
}

/** The misses' band along the top, and the guide lines at 2s and 3s. */
function Guides() {
  const t = useTranslations();

  return (
    <>
      <DottedRule style={styles.band} />
      {GUIDES_MS.map((ms) => (
        <View
          key={ms}
          style={[
            styles.guide,
            { bottom: 8 + (HEIGHT - 26) * answerHeight(ms) },
          ]}
        >
          <DottedRule style={styles.guideRule} />
          <Text style={styles.guideText}>
            {t("wordbook.seconds", { n: ms / 1000 })}
          </Text>
        </View>
      ))}
    </>
  );
}

/** A right answer's dot, or a miss's ✕ in its outcome's colour. */
function AnswerMark({ outcome }: { outcome: HistorySquare["outcome"] }) {
  return outcome === "correct" ? (
    <>
      <PixelArt rows={DOT_EDGE} px={PX} color={colors.ink} />
      <View style={StyleSheet.absoluteFill}>
        <PixelArt rows={DOT_FILL} px={PX} color={colors.player} />
      </View>
    </>
  ) : (
    <PixelArt
      rows={CROSS}
      px={PX}
      color={outcome === "wrong" ? colors.wrongInk : colors.muted}
    />
  );
}

/** The held answer's details sit over its third of the chart. */
const heldAlign = (x: number) =>
  x < 100 / 3 ? "flex-start" : x > 200 / 3 ? "flex-end" : "center";

/**
 * A 2pt dotted line. iOS draws a dotted border only when all four sides have
 * one, so a dotted box shows only its top edge through a 2pt window.
 */
function DottedRule({ style }: { style: object }) {
  return (
    <View style={[styles.rule, style]}>
      <View style={styles.ruleBox} />
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { height: HEIGHT },
  rule: { height: 2, overflow: "hidden" },
  ruleBox: {
    height: 4,
    marginHorizontal: -2,
    borderWidth: 2,
    borderStyle: "dotted",
    borderColor: colors.muted,
  },
  band: { position: "absolute", top: 10, right: 0, left: 0 },
  guide: {
    position: "absolute",
    right: 0,
    left: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: -6,
  },
  guideRule: { flex: 1 },
  guideText: {
    fontFamily: fonts.pixel,
    fontSize: 11,
    lineHeight: 12,
    color: colors.muted,
  },
  dots: { position: "absolute", top: 18, right: 28, bottom: 8, left: 6 },
  dot: {
    position: "absolute",
    width: DOT,
    height: DOT,
    marginBottom: -DOT / 2,
    marginLeft: -DOT / 2,
  },
  miss: {
    position: "absolute",
    top: -18,
    width: DOT,
    height: DOT,
    marginLeft: -DOT / 2,
  },
  held: { position: "absolute", top: -6, right: 0, left: 0 },
  heldText: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontFamily: fonts.pixel,
    fontSize: 13,
    color: colors.board,
    backgroundColor: colors.ink,
  },
});
