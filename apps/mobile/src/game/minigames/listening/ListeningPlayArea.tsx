import {
  type ChoiceMark,
  choiceMark,
} from "@fluency-arcade/core/game/minigames/shared/choiceMark";
import type { LangText as LangTextValue } from "@fluency-arcade/core/game/types";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { FuseBar } from "@/features/duel/FuseBar";
import type { PlayAreaProps } from "@/game/controlsProps";
import { MARK_COLOR } from "@/game/minigames/shared/ChoiceControls";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { ListenIcon } from "./ListenIcon";
import { ListeningFeedback } from "./ListeningFeedback";
import { useSpokenWord } from "./useSpokenWord";

/**
 * Listening's board while a round is on (design round 32, layout E, as a
 * portrait screen draws it): REPLAY with the fuse under it on top, the four
 * meanings below. The outcome takes REPLAY's place.
 */
export function ListeningPlayArea(props: PlayAreaProps) {
  const { rounds, outcome } = props.state;

  // Keyed by the round's number, so each round is said afresh.
  return <ListeningRound key={rounds.length - (outcome ? 1 : 0)} {...props} />;
}

function ListeningRound({
  state,
  pack,
  fuseLit,
  onSubmit,
  onSpoken,
  locked = false,
  band,
}: PlayAreaProps) {
  const t = useTranslations();
  const { round, phase, outcome, promptSpoken } = state;
  const live = phase === "playing" && !locked;
  const { speaking, say, voiceless } = useSpokenWord(
    round.prompt,
    pack.meta.target.voices,
    onSpoken,
  );

  return (
    <View style={styles.play}>
      <View style={styles.side}>
        {band ? (
          band
        ) : outcome && phase === "resolving" ? (
          <ListeningFeedback state={state} />
        ) : (
          <>
            <ReplayButton
              word={round.prompt}
              speaking={speaking}
              voiceless={voiceless}
              live={live}
              say={say}
            />
            <FuseBar
              lit={fuseLit}
              waiting={!promptSpoken}
              style={styles.fuse}
            />
          </>
        )}
      </View>
      <View
        accessibilityLabel={t("listening.meaningsLabel")}
        style={styles.meanings}
      >
        {(round.options ?? []).map((option) => (
          <Meaning
            key={`${round.promptId}-${option}`}
            option={{
              text: option,
              lang: round.answerLang.code,
              dir: round.answerLang.dir,
            }}
            mark={choiceMark(option, round, outcome)}
            live={live}
            onPress={() => onSubmit(option)}
          />
        ))}
      </View>
    </View>
  );
}

/** REPLAY: says the word again. With no voice for the language, it only shows the word, written where the speaker was, so the round can still be played. */
function ReplayButton({
  word,
  speaking,
  voiceless,
  live,
  say,
}: {
  word: LangTextValue;
  speaking: boolean;
  voiceless: boolean;
  live: boolean;
  say: () => void;
}) {
  const t = useTranslations();
  const pressable = live && !voiceless;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={voiceless ? undefined : t("listening.replayAria")}
      accessibilityState={{ disabled: !pressable }}
      disabled={!pressable}
      onPress={say}
      style={({ pressed }) => [
        styles.replay,
        speaking && styles.saying,
        pressed && styles.pressed,
      ]}
    >
      {voiceless ? (
        <LangText
          t={word}
          numberOfLines={2}
          adjustsFontSizeToFit
          style={styles.writtenPrompt}
        />
      ) : (
        <>
          <ListenIcon saying={speaking} px={5} color={colors.ink} />
          <Text style={styles.replayLabel}>{t("listening.replay")}</Text>
        </>
      )}
    </Pressable>
  );
}

/** One meaning: a full-width row, its text stepping down rather than cut off. */
function Meaning({
  option,
  mark,
  live,
  onPress,
}: {
  option: Pick<LangTextValue, "text" | "lang" | "dir">;
  mark: ChoiceMark | undefined;
  live: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !live }}
      disabled={!live}
      onPress={onPress}
      style={({ pressed }) => [
        styles.meaning,
        mark && { backgroundColor: MARK_COLOR[mark] },
        pressed && styles.pressed,
      ]}
    >
      <LangText
        t={option}
        numberOfLines={2}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
        style={styles.meaningText}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  play: { flex: 1, gap: 18, padding: 16, paddingBottom: 20 },
  side: { flex: 1, gap: 14 },
  replay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 12,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(6, colors.ink),
  },
  // While the word is being said.
  saying: { backgroundColor: colors.accent },
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
  replayLabel: {
    fontFamily: fonts.pixelBold,
    fontSize: 24,
    letterSpacing: 2,
    color: colors.ink,
  },
  writtenPrompt: {
    alignSelf: "stretch",
    fontSize: 36,
    lineHeight: 42,
    color: colors.ink,
    textAlign: "center",
  },
  // The web's: the full width under REPLAY.
  fuse: { width: "100%", height: 12, marginTop: 0 },
  meanings: { gap: 12 },
  meaning: {
    justifyContent: "center",
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 6,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4, colors.ink),
  },
  meaningText: { fontSize: 22, lineHeight: 28, color: colors.ink },
});
