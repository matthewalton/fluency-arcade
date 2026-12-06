import type { Miss, Round } from "@fluency-arcade/core/game/types";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { PixelArt } from "@/components/ui/PixelArt";
import { colors, fonts } from "@/theme/theme";

/** The review list's 7 × 7 pixel icons, as the web app draws them (`ReviewIcons.tsx`). */
const TICK = ["0000000", "0000001", "0000010", "1000100", "0101000", "0010000"];
const CROSS = [
  "1100011",
  "0110110",
  "0011100",
  "0001000",
  "0011100",
  "0110110",
  "1100011",
];
const CLOCK = [
  "0011100",
  "0100010",
  "1001001",
  "1001001",
  "1001101",
  "0100010",
  "0011100",
];
const ICON_PX = 2;

/** The rounds lost, each as what was asked, the accepted answer and what the player did. */
export function ReviewList({ misses }: { misses: Miss[] }) {
  const t = useTranslations();

  return (
    <View>
      <Text accessibilityRole="header" style={styles.heading}>
        {t("toReview")}
      </Text>
      {/* Index keys: the list is fixed while shown. */}
      {misses.map((miss, i) => (
        <MissRow key={i} miss={miss} />
      ))}
    </View>
  );
}

function MissRow({ miss }: { miss: Miss }) {
  const t = useTranslations();
  const { round } = miss;
  // A gap round's own prompt is the answer's sentence, so its translation is what was asked.
  const asked = round.gap ? round.translation : round.prompt;

  return (
    <View style={styles.row}>
      {asked && <LangText t={asked} style={styles.asked} />}
      <View style={styles.line}>
        <View style={styles.icon}>
          <PixelArt rows={TICK} px={ICON_PX} color={colors.playerInk} />
        </View>
        <Answer round={round} />
      </View>
      {miss.reason === "timeout" ? (
        <View style={styles.line}>
          <View style={styles.icon}>
            <PixelArt rows={CLOCK} px={ICON_PX} color={colors.muted} />
          </View>
          <Text style={styles.slow}>{t("tooSlowShort")}</Text>
        </View>
      ) : (
        miss.given != null && (
          <View style={styles.line}>
            <View style={styles.icon}>
              <PixelArt rows={CROSS} px={ICON_PX} color={colors.wrongInk} />
            </View>
            <LangText
              t={{
                text: miss.given,
                lang: round.answerLang.code,
                dir: round.answerLang.dir,
              }}
              accessibilityLabel={`${t("youAnswered")} ${miss.given}`}
              style={styles.given}
            />
          </View>
        )
      )}
    </View>
  );
}

/** The accepted answer; a gap round's is its whole sentence with the missing piece marked. */
function Answer({ round }: { round: Round }) {
  if (!round.gap) {
    return <LangText t={round.reveal} style={styles.answer} />;
  }

  return (
    <Text
      accessibilityLanguage={round.prompt.lang}
      style={[styles.answer, { writingDirection: round.prompt.dir }]}
    >
      {round.gap.before}
      <Text style={styles.piece}>{round.reveal.text}</Text>
      {round.gap.after}
    </Text>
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
  row: {
    gap: 4,
    paddingVertical: 14,
    borderTopWidth: 4,
    borderColor: colors.track,
  },
  // What was asked lines up with the text beside the icons.
  asked: { paddingLeft: 22, fontSize: 17, lineHeight: 22, color: colors.muted },
  line: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  icon: { paddingTop: 8 },
  answer: {
    flex: 1,
    fontFamily: fonts.words,
    fontSize: 24,
    lineHeight: 31,
    color: colors.ink,
  },
  piece: { backgroundColor: colors.player },
  given: { flex: 1, fontSize: 21, lineHeight: 28, color: colors.wrongInk },
  slow: {
    paddingTop: 3,
    fontFamily: fonts.pixel,
    fontSize: 17,
    letterSpacing: 1,
    color: colors.muted,
  },
});
