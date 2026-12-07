import type { RaceState } from "@fluency-arcade/core/game/minigames/typing-race/race";
import { typedInput } from "@fluency-arcade/core/game/minigames/typing-race/raceInput";
import type { RaceText } from "@fluency-arcade/core/game/minigames/typing-race/raceText";
import { isWrongScript } from "@fluency-arcade/core/lib/script";
import type { LanguageInfo, PackShell } from "@fluency-arcade/core/packs/types";
import { type ComponentRef, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useTranslations } from "use-intl";

import { Countdown } from "@/features/duel/Countdown";
import { useAnnounce } from "@/lib/useAnnounce";
import { colors, fonts } from "@/theme/theme";

import { freshText } from "./raceField";
import { RaceWords } from "./RaceWords";

/** The lines of text on show; finished lines scroll away above them. */
const LINES = 4;

/** WORDS are set larger than SENTENCES, which have more to fit on a line. */
const TEXT_SIZE: Record<RaceText, { fontSize: number; lineHeight: number }> = {
  words: { fontSize: 28, lineHeight: 44 },
  sentences: { fontSize: 23, lineHeight: 38 },
};

/**
 * The hidden input's handlers. Its text is never rewritten, only read for
 * what is new. A word typed on the wrong keyboard (none of the
 * language's letters) isn't finished or counted, and the hint shows; the
 * clock keeps running, so it can't pause the run.
 */
function useRaceField(
  target: LanguageInfo,
  { phase, typed }: RaceState,
  onType: (value: string) => void,
  onEnter: () => void,
) {
  const t = useTranslations();
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  // The field's length, and how much of it the run has had as finished words (`freshText`).
  const field = useRef({ length: 0, used: 0 });
  // Words caught on the wrong keyboard in a row; a word on the right one clears it.
  const [caught, setCaught] = useState(0);
  const hint =
    caught > 0 ? t("switchKeyboard", { language: target.name }) : undefined;

  useAnnounce(hint);

  const change = (value: string) => {
    // The countdown takes no typing: GO starts on an empty word.
    const { fresh, used } =
      phase === "playing"
        ? freshText(value, field.current.used)
        : { fresh: "", used: value.length };

    field.current = { length: value.length, used };
    // React Native doesn't say which syllable a keyboard is still composing.
    const input = typedInput(fresh, "", target.script);

    // The hint stays until a word is finished on the right keyboard.
    if (input.keyboard === "wrong") {
      setCaught(caught + 1);
    } else if (input.keyboard === "right") {
      setCaught(0);
    }

    onType(input.value);
  };

  const enter = () => {
    if (isWrongScript(typed, target.script)) {
      setCaught(caught + 1);

      return;
    }

    field.current.used = field.current.length;
    onEnter();
  };

  /** A tap on the page can put the caret inside the unseen text: typing always goes on at its end. */
  const keepCaretAtEnd = ({ start, end }: { start: number; end: number }) => {
    const { length } = field.current;

    if (start !== length || end !== length) {
      inputRef.current?.setSelection(length, length);
    }
  };

  return { inputRef, hint, change, enter, keepCaretAtEnd };
}

/**
 * The page of text: the words wrap over a fixed number of lines, and
 * finished lines scroll up a line at a time so the current word stays on the
 * first or second line. One hidden input owns the keyboard, which opens on
 * START (the countdown) and stays up for the run; the input lies unseen
 * over the text, so a tap on the text brings the keyboard back. The countdown shows in the text's place.
 */
export function RaceBoard({
  state,
  pack,
  text,
  onType,
  onEnter,
  rivalAt,
}: {
  state: RaceState;
  pack: PackShell;
  text: RaceText;
  onType: (value: string) => void;
  onEnter: () => void;
  /** Versus: the word the rival is on; absent solo. */
  rivalAt?: number;
}) {
  const t = useTranslations();
  const linesRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const { target } = pack.meta;
  const size = TEXT_SIZE[text];
  const { inputRef, hint, change, enter, keepCaretAtEnd } = useRaceField(
    target,
    state,
    onType,
    onEnter,
  );

  /** Scrolls whole lines, so the current word's line is the first or second shown. */
  const keepInView = (top: number) => {
    const line = Math.round(top / size.lineHeight);

    linesRef.current?.scrollTo({
      y: Math.max(0, line - 1) * size.lineHeight,
      animated: false,
    });
  };

  return (
    <View accessibilityLabel={t("race.textLabel")} style={styles.page}>
      {state.phase === "countdown" ? (
        <Countdown count={state.count} />
      ) : (
        <ScrollView
          ref={linesRef}
          scrollEnabled={false}
          accessibilityLanguage={target.code}
          style={[styles.lines, { maxHeight: LINES * size.lineHeight }]}
          contentContainerStyle={[styles.words, { direction: target.dir }]}
        >
          <RaceWords
            state={state}
            size={size}
            onCurrentTop={keepInView}
            rivalAt={rivalAt}
          />
        </ScrollView>
      )}
      <TextInput
        ref={inputRef}
        accessibilityLabel={t("race.inputLabel")}
        accessibilityLanguage={target.code}
        onChangeText={change}
        onSubmitEditing={enter}
        // Enter finishes the word and the keyboard stays up.
        submitBehavior="submit"
        // START and START AGAIN mount the input: the native prop opens the keyboard with it.
        autoFocus
        onSelectionChange={(e) => keepCaretAtEnd(e.nativeEvent.selection)}
        caretHidden
        contextMenuHidden
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        autoComplete="off"
        style={styles.input}
      />
      <Text accessibilityLiveRegion="polite" style={styles.hint}>
        {hint}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
    paddingBottom: 4,
  },
  // Shrinks on a short screen, so the text stays above the keyboard.
  lines: { flexGrow: 0, alignSelf: "stretch" },
  // Six of the page's side points sit inside, so versus's rival caret before a line's first word isn't clipped.
  words: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 8,
    paddingHorizontal: 6,
  },
  // Over the whole page and never seen: the text under it shows what is typed.
  input: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    fontSize: 1,
    color: "transparent",
  },
  // Its line is kept while empty, so the text doesn't move when the hint shows.
  hint: {
    alignSelf: "stretch",
    minHeight: 20,
    fontFamily: fonts.words,
    fontSize: 14,
    color: colors.wrongInk,
  },
});
