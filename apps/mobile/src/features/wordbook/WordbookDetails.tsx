import { whyText } from "@fluency-arcade/core/features/wordbook/labelText";
import { secondsText } from "@fluency-arcade/core/features/wordbook/rowText";
import type {
  GroupedEntry,
  WordbookDetail,
} from "@fluency-arcade/core/features/wordbook/wordbook";
import {
  type GameFilter,
  longestRun,
} from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { langText, type PromptKind } from "@fluency-arcade/core/game/types";
import { dateText } from "@fluency-arcade/core/lib/dayText";
import type {
  LanguageInfo,
  LanguagePack,
} from "@fluency-arcade/core/packs/types";
import { useQuery } from "@tanstack/react-query";
import { StyleSheet, Text, View } from "react-native";
import { useLocale, useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { colors, fonts } from "@/theme/theme";

import { ByPrompt } from "./ByPrompt";
import { wordStatsQuery } from "./wordbookQueries";

/**
 * An opened row, as the web's: the WHY line for its label, then right
 * answers by prompt kind, the item's stats, and the wrong answers given. The round log's part comes from
 * the word stats route; the stats open once it arrives or fails, so they
 * open at their final height and never grow.
 */
export function WordbookDetails({
  pack,
  entry,
  at,
  game,
}: {
  pack: LanguagePack;
  entry: GroupedEntry;
  /** When the labels were worked out, which the WHY line counts from. */
  at: Date;
  game: GameFilter;
}) {
  const t = useTranslations();
  const lang = useLocale();
  const { data, isError } = useQuery(
    wordStatsQuery(pack.meta.id, entry.itemId),
  );

  if (!data && !isError) {
    return null;
  }

  const ready: WordbookDetail | null = data ?? null;
  const { target, base } = pack.meta;
  const languageOf = (kind: PromptKind) =>
    kind === "toBase" || kind === "matchToBase" ? base : target;
  const stats = [
    {
      label: t("wordbook.missedInARow"),
      value: String(longestRun(entry.kinds, game)),
    },
    {
      label: t("wordbook.rightInARow"),
      value: ready ? String(ready.rightInARow) : t("wordbook.none"),
    },
    { label: t("wordbook.tooSlow"), value: String(entry.timeouts) },
    {
      label: t("wordbook.averageAnswer"),
      value: ready ? secondsText(ready.averageMs, t) : t("wordbook.none"),
    },
    {
      label: t("wordbook.firstSeen"),
      value: dateText(entry.firstSeenAt, lang, t),
    },
  ];

  return (
    <View style={styles.details}>
      <Text style={styles.why}>
        <Text style={styles.whyLabel}>
          {t("wordbook.whyLabel", {
            label: t(`wordbook.labels.${entry.label.label}`),
          })}
        </Text>{" "}
        {whyText(entry.label, at, t)}
      </Text>
      <ByPrompt entry={entry} languageOf={languageOf} />
      <View style={styles.stats}>
        {stats.map((st) => (
          <View key={st.label} accessible style={styles.stat}>
            <Text style={styles.statValue}>{st.value}</Text>
            <Text style={styles.statLabel}>{st.label}</Text>
          </View>
        ))}
      </View>
      {ready && ready.wrongAnswers.length > 0 && (
        <WrongAnswers detail={ready} languageOf={languageOf} />
      )}
    </View>
  );
}

/** The wrong answers given, most often first. */
function WrongAnswers({
  detail,
  languageOf,
}: {
  detail: WordbookDetail;
  languageOf: (kind: PromptKind) => LanguageInfo;
}) {
  const t = useTranslations();

  return (
    <View style={styles.section}>
      <Text style={styles.sectionLabel}>{t("wordbook.wrongAnswers")}</Text>
      <View style={styles.givens}>
        {detail.wrongAnswers.map((g) => (
          <View key={`${g.kind}:${g.given}`} accessible style={styles.given}>
            <LangText
              t={langText(languageOf(g.kind), g.given)}
              style={styles.givenText}
            />
            {g.count > 1 && (
              <Text
                accessibilityLabel={t("wordbook.timesAria", { n: g.count })}
                style={styles.givenCount}
              >
                {t("wordbook.times", { n: g.count })}
              </Text>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  sectionLabel: {
    fontFamily: fonts.pixel,
    fontSize: 12,
    letterSpacing: 2,
    color: colors.muted,
  },
  why: {
    marginTop: 8,
    fontFamily: fonts.words,
    fontSize: 16,
    lineHeight: 22,
    color: colors.ink,
  },
  whyLabel: {
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    letterSpacing: 2,
  },
  details: {
    gap: 14,
    paddingHorizontal: 12,
    paddingTop: 4,
    paddingBottom: 12,
    backgroundColor: colors.track,
  },
  stats: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 8,
  },
  // Two to a row, as on the web's phone layout; the fifth keeps its width.
  stat: {
    width: "48%",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: colors.white,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  statValue: { fontFamily: fonts.pixelBold, fontSize: 20, color: colors.ink },
  statLabel: {
    fontFamily: fonts.pixel,
    fontSize: 11,
    letterSpacing: 1,
    color: colors.muted,
  },
  givens: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  given: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 2,
    backgroundColor: colors.white,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  givenText: { fontSize: 20, color: colors.wrongInk },
  givenCount: { fontFamily: fonts.pixel, fontSize: 13, color: colors.muted },
});
