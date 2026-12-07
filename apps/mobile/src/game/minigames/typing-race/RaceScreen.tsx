import { FUSE_SEGMENTS, RACE_TEXTS } from "@fluency-arcade/core/config/game";
import { timeBarLit } from "@fluency-arcade/core/game/minigames/typing-race/race";
import type { Difficulty } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { PixelButton } from "@/components/ui/PixelButton";
import { ToggleRow } from "@/components/ui/ToggleRow";
import { DuelFrame } from "@/features/duel/DuelFrame";
import { FuseBar } from "@/features/duel/FuseBar";
import { useSettings } from "@/features/settings/SettingsProvider";

import { RaceBoard } from "./RaceBoard";
import { RaceGameOver } from "./RaceGameOver";
import { RaceHud } from "./RaceHud";
import { useRace } from "./useRace";
import { useRaceSounds } from "./useRaceSounds";

/**
 * A Typing race run in the duel frame: the HUD and the time bar, then the
 * WORDS / SENTENCES switch over START, the page of text, or game over. A
 * signed-in account's run counts in its word history and best scores; a
 * guest's keeps nothing.
 */
export function RaceScreen({
  pack,
  difficulty,
  onBack,
  onOpenSignIn,
}: {
  pack: LanguagePack;
  difficulty: Difficulty;
  onBack: () => void;
  onOpenSignIn: () => void;
}) {
  const t = useTranslations();
  const { raceText, setRaceText } = useSettings();
  const { state, signedIn, secondsLeft, start, type, enter } = useRace(
    pack,
    difficulty,
    raceText,
  );
  const { phase } = state;
  const lit =
    phase === "playing"
      ? timeBarLit(secondsLeft * 1000)
      : phase === "gameOver"
        ? 0
        : FUSE_SEGMENTS;

  useRaceSounds(state, lit);

  return (
    <Screen>
      <DuelFrame name={t("modes.typing-race")} onBack={onBack}>
        <RaceHud state={state} secondsLeft={secondsLeft} />
        <View style={styles.timeBar}>
          <FuseBar lit={lit} />
        </View>
        {phase === "idle" ? (
          <View style={styles.ready}>
            <View style={styles.text}>
              <ToggleRow
                onBoard
                label={t("race.textLabel")}
                options={RACE_TEXTS.map((text) => ({
                  value: text,
                  label: t(`race.texts.${text}`),
                }))}
                value={raceText}
                onChange={setRaceText}
              />
            </View>
            <PixelButton
              label={t("start")}
              onPress={start}
              style={styles.start}
              labelStyle={styles.startLabel}
            />
          </View>
        ) : phase === "gameOver" ? (
          <RaceGameOver
            state={state}
            pack={pack}
            signedIn={signedIn}
            onStart={start}
            onOpenSignIn={onOpenSignIn}
          />
        ) : (
          <RaceBoard
            state={state}
            pack={pack}
            text={raceText}
            onType={type}
            onEnter={enter}
          />
        )}
      </DuelFrame>
    </Screen>
  );
}

const styles = StyleSheet.create({
  timeBar: { alignItems: "center", paddingBottom: 6 },
  ready: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 28,
    paddingHorizontal: 16,
  },
  text: { width: 260 },
  // Not full-width: the button is as wide as its word needs.
  start: { minWidth: 180, minHeight: 60 },
  startLabel: { fontSize: 28, letterSpacing: 3 },
});
