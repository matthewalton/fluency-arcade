import type { DuelState } from "@fluency-arcade/core/game/duel";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import type { ComponentType } from "react";
import { StyleSheet, View } from "react-native";

import type { ControlsProps, PlayAreaProps } from "@/game/controlsProps";
import { ListeningPlayArea } from "@/game/minigames/listening/ListeningPlayArea";
import { MatchPlayArea } from "@/game/minigames/matching-pairs/MatchPlayArea";
import type { MobileRoundMinigameId } from "@/game/minigames/mobileMinigames";
import { SentencePlayArea } from "@/game/minigames/sentence-building/SentencePlayArea";
import { ChoiceControls } from "@/game/minigames/shared/ChoiceControls";
import { WordStrikeControls } from "@/game/minigames/word-strike/WordStrikeControls";
import { BORDER, colors } from "@/theme/theme";

import { PromptBoard } from "./PromptBoard";

/**
 * How each minigame takes answers: controls in the strip under the shared
 * prompt, or its own play area in place of both once the first round is on.
 */
export const VIEWS: Record<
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

/** The board under the HUD before game over: the ready screen, the countdown and each round, in `minigameId`'s view. */
export function DuelBoard({
  state,
  pack,
  minigameId,
  fuseLit,
  onStart,
  onSubmit,
  onSpoken,
}: {
  state: DuelState;
  pack: LanguagePack;
  minigameId: MobileRoundMinigameId;
  fuseLit: number;
  onStart: () => void;
  onSubmit: (answer: string, itemId?: string) => void;
  onSpoken: () => void;
}) {
  const { Controls, PlayArea } = VIEWS[minigameId];
  // A play area shows from its first round: the board holds START and the countdown alone.
  const waiting = state.phase === "idle" || state.phase === "countdown";

  if (PlayArea && !waiting) {
    return (
      <PlayArea
        state={state}
        pack={pack}
        fuseLit={fuseLit}
        onSubmit={onSubmit}
        onSpoken={onSpoken}
      />
    );
  }

  return (
    <>
      <PromptBoard
        state={state}
        pack={pack}
        fuseLit={fuseLit}
        onStart={onStart}
      />
      {Controls && (
        <View style={styles.strip}>
          <Controls
            round={state.round}
            phase={state.phase}
            outcome={state.outcome}
            onSubmit={onSubmit}
          />
        </View>
      )}
    </>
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
