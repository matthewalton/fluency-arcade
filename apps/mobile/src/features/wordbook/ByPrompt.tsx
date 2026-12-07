import { percent } from "@fluency-arcade/core/features/wordbook/rowText";
import type { WordbookEntry } from "@fluency-arcade/core/features/wordbook/wordbook";
import type { PromptKind } from "@fluency-arcade/core/game/types";
import type { LanguageInfo } from "@fluency-arcade/core/packs/types";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { colors, fonts } from "@/theme/theme";

const METER_SQUARES = 5;

/** An opened row's BY PROMPT: right answers out of all for each prompt kind the item was asked in, with a meter. */
export function ByPrompt({
  entry,
  languageOf,
}: {
  entry: WordbookEntry;
  /** The language a prompt kind's answer is given in. */
  languageOf: (kind: PromptKind) => LanguageInfo;
}) {
  const t = useTranslations();

  return (
    <View style={styles.section}>
      <Text style={styles.label}>{t("wordbook.byPrompt")}</Text>
      {entry.kinds.map((k) => {
        const total = k.right + k.wrong + k.timeouts;
        const filled = Math.round(
          (METER_SQUARES * k.right) / Math.max(total, 1),
        );

        return (
          <View key={k.kind} style={styles.kind}>
            <View style={styles.kindHead}>
              <Text style={styles.kindName}>
                {t(`wordbook.promptKinds.${k.kind}`, {
                  language: languageOf(k.kind).name,
                })}
              </Text>
              <View
                accessible
                accessibilityRole="image"
                accessibilityLabel={t("wordbook.meterAria", {
                  n: percent(k.right, total),
                })}
                style={styles.meter}
              >
                {/* Index keys: the meter's squares are fixed while shown. */}
                {Array.from({ length: METER_SQUARES }, (_, i) => (
                  <View
                    key={i}
                    style={[
                      styles.square,
                      i < filled ? styles.squareOn : styles.squareOff,
                    ]}
                  />
                ))}
              </View>
            </View>
            <Text style={styles.kindCount}>
              {t("wordbook.rightOf", { right: k.right, total })}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  label: {
    fontFamily: fonts.pixel,
    fontSize: 12,
    letterSpacing: 2,
    color: colors.muted,
  },
  kind: { gap: 6 },
  kindHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  kindName: {
    flexShrink: 1,
    fontFamily: fonts.words,
    fontSize: 16,
    color: colors.ink,
  },
  meter: { flexDirection: "row", gap: 3 },
  square: { width: 14, height: 14 },
  squareOn: { backgroundColor: colors.player },
  squareOff: { backgroundColor: colors.wrongInk },
  kindCount: {
    fontFamily: fonts.pixel,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.softInk,
  },
});
