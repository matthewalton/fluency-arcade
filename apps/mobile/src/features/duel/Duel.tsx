import { duelDirection } from "@fluency-arcade/core/game/minigames/shared/ids";
import type { Difficulty, Direction } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQuery } from "@tanstack/react-query";
import { type ComponentType, useEffect, useState } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { PixelButton } from "@/components/ui/PixelButton";
import { useSignedIn } from "@/features/account/authClient";
import type { ControlsProps } from "@/game/controlsProps";
import { ChoiceControls } from "@/game/minigames/gap-guard/ChoiceControls";
import {
  MINIGAME_RULES,
  type MobileMinigameId,
} from "@/game/minigames/mobileMinigames";
import { WordStrikeControls } from "@/game/minigames/word-strike/WordStrikeControls";
import { useSoloDuel } from "@/game/useSoloDuel";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { bestQuery } from "./accountSaves";
import { GameOverPanel } from "./GameOverPanel";
import { Hud } from "./Hud";
import { PromptBoard } from "./PromptBoard";
import { useSaveDuel } from "./useSaveDuel";

/** How each minigame takes answers, in the strip under the prompt. */
const CONTROLS: Record<MobileMinigameId, ComponentType<ControlsProps>> = {
  "word-strike": WordStrikeControls,
  "gap-guard": ChoiceControls,
};

/** No direction switch in the app yet: Word Strike asks base → target, the web app's first setting. */
const DIRECTION: Direction = "toTarget";

/** The red frame that flashes twice when a heart of yours breaks. */
function HurtFlash() {
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    const flash = Animated.sequence(
      [0, 1, 0].map((toValue) =>
        Animated.timing(opacity, {
          toValue,
          delay: 120,
          duration: 0,
          useNativeDriver: true,
        }),
      ),
    );

    flash.start();

    return () => flash.stop();
  }, [opacity]);

  return (
    <Animated.View pointerEvents="none" style={[styles.hurt, { opacity }]} />
  );
}

/**
 * One duel: the ready screen, the rounds and game over, with BACK to the hub
 * above the board. The board shrinks to stay above the keyboard. A signed-in
 * account's duel counts in its word history and best scores; a guest's keeps
 * nothing.
 */
export function Duel({
  pack,
  minigameId,
  difficulty,
  onBack,
  onOpenSignIn,
}: {
  pack: LanguagePack;
  minigameId: MobileMinigameId;
  difficulty: Difficulty;
  onBack: () => void;
  onOpenSignIn: () => void;
}) {
  const t = useTranslations();
  const reduceMotion = useReduceMotion();
  const rules = MINIGAME_RULES[minigameId];
  const packId = pack.meta.id;
  const signedIn = useSignedIn();
  const { data: best = null } = useQuery(
    bestQuery(packId, minigameId, signedIn),
  );
  const { state, fuseLit, start, submit } = useSoloDuel(
    pack,
    rules,
    { direction: DIRECTION, difficulty },
    best,
  );

  useSaveDuel(
    signedIn,
    { packId, minigameId, direction: duelDirection(minigameId, DIRECTION) },
    state,
  );
  const Controls = CONTROLS[minigameId];

  return (
    <Screen>
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        <PixelButton
          variant="quiet"
          label={`< ${t("nav.back")}`}
          accessibilityLabel={t("menuAria")}
          onPress={onBack}
          style={styles.back}
        />
        <View style={styles.board}>
          <Text accessibilityRole="header" style={styles.namePlate}>
            {t(`modes.${minigameId}`).toUpperCase()}
          </Text>
          <Hud state={state} />
          {state.phase === "gameOver" ? (
            <GameOverPanel
              state={state}
              pack={pack}
              signedIn={signedIn}
              onStart={start}
              onOpenSignIn={onOpenSignIn}
            />
          ) : (
            <>
              <PromptBoard
                state={state}
                pack={pack}
                fuseLit={fuseLit}
                onStart={start}
              />
              <View style={styles.strip}>
                <Controls
                  round={state.round}
                  phase={state.phase}
                  outcome={state.outcome}
                  onSubmit={submit}
                />
              </View>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
      {state.hurtKey > 0 && !reduceMotion && <HurtFlash key={state.hurtKey} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, gap: 14 },
  back: { alignSelf: "flex-start", paddingHorizontal: 12 },
  board: {
    flex: 1,
    // Room for the board's shadow.
    marginRight: 8,
    marginBottom: 8,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(8),
  },
  // The game's name on a dark plate set into the board's top edge.
  namePlate: {
    position: "absolute",
    top: -BORDER,
    alignSelf: "center",
    zIndex: 1,
    paddingHorizontal: 17,
    paddingTop: 5,
    paddingBottom: 3,
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    letterSpacing: 2,
    color: colors.board,
    backgroundColor: colors.ink,
  },
  strip: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
    backgroundColor: colors.strip,
    borderTopWidth: BORDER,
    borderColor: colors.ink,
  },
  hurt: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderWidth: 8,
    borderColor: colors.rival,
  },
});
