import { duelDirection } from "@fluency-arcade/core/game/minigames/shared/ids";
import type { Difficulty, Direction } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQuery } from "@tanstack/react-query";
import type { ComponentType } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { useSignedIn } from "@/features/account/authClient";
import type { ControlsProps, PlayAreaProps } from "@/game/controlsProps";
import { ListeningPlayArea } from "@/game/minigames/listening/ListeningPlayArea";
import { MatchPlayArea } from "@/game/minigames/matching-pairs/MatchPlayArea";
import {
  MINIGAME_RULES,
  type MobileRoundMinigameId,
} from "@/game/minigames/mobileMinigames";
import { SentencePlayArea } from "@/game/minigames/sentence-building/SentencePlayArea";
import { ChoiceControls } from "@/game/minigames/shared/ChoiceControls";
import { WordStrikeControls } from "@/game/minigames/word-strike/WordStrikeControls";
import { useSoloDuel } from "@/game/useSoloDuel";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { BORDER, colors } from "@/theme/theme";

import { bestQuery } from "./accountSaves";
import { DuelFrame } from "./DuelFrame";
import { GameOverPanel } from "./GameOverPanel";
import { Hud } from "./Hud";
import { HurtFlash } from "./HurtFlash";
import { PromptBoard } from "./PromptBoard";
import { useSaveDuel } from "./useSaveGame";

/**
 * How each minigame takes answers: controls in the strip under the shared
 * prompt, or its own play area in place of both once the first round is on.
 */
const VIEWS: Record<
  MobileRoundMinigameId,
  | { Controls: ComponentType<ControlsProps>; PlayArea?: never }
  | { PlayArea: ComponentType<PlayAreaProps>; Controls?: never }
> = {
  "word-strike": { Controls: WordStrikeControls },
  "gap-guard": { Controls: ChoiceControls },
  "multiple-choice": { Controls: ChoiceControls },
  "sentence-building": { PlayArea: SentencePlayArea },
  "matching-pairs": { PlayArea: MatchPlayArea },
  listening: { PlayArea: ListeningPlayArea },
};

/**
 * One duel: the ready screen, the rounds and game over, in the duel frame. A
 * signed-in account's duel counts in its word history and best scores; a
 * guest's keeps nothing.
 */
export function Duel({
  pack,
  minigameId,
  difficulty,
  direction,
  onBack,
  onOpenSignIn,
}: {
  pack: LanguagePack;
  minigameId: MobileRoundMinigameId;
  difficulty: Difficulty;
  /** Word Strike's; the other minigames ask their own way round. */
  direction: Direction;
  onBack: () => void;
  onOpenSignIn: () => void;
}) {
  const t = useTranslations();
  const reduceMotion = useReduceMotion();
  const packId = pack.meta.id;
  const signedIn = useSignedIn();
  const { data: best = null } = useQuery(
    bestQuery(packId, minigameId, signedIn),
  );
  const { state, fuseLit, start, submit, spoken } = useSoloDuel(
    pack,
    MINIGAME_RULES[minigameId],
    { direction, difficulty },
    best,
  );

  useSaveDuel(
    signedIn,
    { packId, minigameId, direction: duelDirection(minigameId, direction) },
    state,
  );
  const { Controls, PlayArea } = VIEWS[minigameId];
  // A play area shows from its first round: the board holds START and the countdown alone.
  const waiting = state.phase === "idle" || state.phase === "countdown";

  return (
    <Screen>
      <DuelFrame name={t(`modes.${minigameId}`)} onBack={onBack}>
        <Hud state={state} />
        {state.phase === "gameOver" ? (
          <GameOverPanel
            state={state}
            pack={pack}
            signedIn={signedIn}
            onStart={start}
            onOpenSignIn={onOpenSignIn}
          />
        ) : PlayArea && !waiting ? (
          <PlayArea
            state={state}
            pack={pack}
            fuseLit={fuseLit}
            onSubmit={submit}
            onSpoken={spoken}
          />
        ) : (
          <>
            <PromptBoard
              state={state}
              pack={pack}
              fuseLit={fuseLit}
              onStart={start}
            />
            {Controls && (
              <View style={styles.strip}>
                <Controls
                  round={state.round}
                  phase={state.phase}
                  outcome={state.outcome}
                  onSubmit={submit}
                />
              </View>
            )}
          </>
        )}
      </DuelFrame>
      {state.hurtKey > 0 && !reduceMotion && <HurtFlash key={state.hurtKey} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  strip: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
    backgroundColor: colors.strip,
    borderTopWidth: BORDER,
    borderColor: colors.ink,
  },
});
