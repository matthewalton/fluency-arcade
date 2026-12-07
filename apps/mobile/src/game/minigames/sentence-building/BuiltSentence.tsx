import {
  boardWords,
  NO_EDGES,
} from "@fluency-arcade/core/game/minigames/sentence-building/sentenceBuildingRounds";
import type { Outcome, Round } from "@fluency-arcade/core/game/types";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { colors, fonts } from "@/theme/theme";

/**
 * The sentence as built so far, in a box of fixed height; a word taps back
 * out. The sentence's opening and final punctuation sit fixed around the
 * words (the final one greyed until every word is placed), and the word
 * placed first shows a capital, as core's `builtSentence` checks it.
 */
export function BuiltSentence({
  round,
  placed,
  outcome,
  live,
  onTakeBack,
}: {
  round: Round;
  placed: readonly number[];
  /** Set once the round has resolved: the words show right if the player won it, wrong otherwise. */
  outcome: Outcome | null;
  /** Whether a placed word can be taken back: false once the round has resolved. */
  live: boolean;
  onTakeBack: (tile: number) => void;
}) {
  const t = useTranslations();
  const { start, end } = round.edges ?? NO_EDGES;
  const complete = placed.length === (round.options?.length ?? 0);
  const { code, dir } = round.answerLang;
  const mark = outcome
    ? outcome.loser === "rival"
      ? styles.right
      : styles.wrong
    : null;

  return (
    <View
      accessibilityLabel={t("sentence.answerRow")}
      style={[styles.built, { direction: dir }, round.joined && styles.joined]}
    >
      {start !== "" && <Text style={[styles.text, mark]}>{start}</Text>}
      {boardWords(round, placed).map((word, k) => (
        <Pressable
          key={placed[k]}
          accessibilityRole="button"
          accessibilityLanguage={code}
          accessibilityState={{ disabled: !live }}
          disabled={!live}
          onPress={() => onTakeBack(placed[k])}
          style={[styles.word, mark && styles.settled]}
        >
          <Text style={[styles.text, mark]}>{word}</Text>
        </Pressable>
      ))}
      {!outcome && !complete && <View style={styles.cursor} />}
      {end !== "" && (
        <Text style={[styles.text, mark, !complete && styles.waiting]}>
          {end}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // A fixed height, so the board doesn't move as words are placed.
  built: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    alignContent: "center",
    justifyContent: "center",
    alignSelf: "stretch",
    columnGap: 8,
    rowGap: 4,
    height: 132,
    overflow: "hidden",
  },
  // A sentence written without spaces: its tiles touch.
  joined: { columnGap: 0 },
  word: {
    minHeight: 40,
    justifyContent: "center",
    borderBottomWidth: 4,
    borderStyle: "dotted",
    borderColor: colors.line,
  },
  settled: { borderColor: "transparent" },
  text: {
    fontFamily: fonts.words,
    fontSize: 26,
    lineHeight: 34,
    color: colors.ink,
  },
  right: { color: colors.playerInk },
  wrong: { color: colors.rivalInk },
  waiting: { color: colors.line },
  cursor: { width: 4, height: 28, backgroundColor: colors.accent },
});
