import type { DuelState } from "@fluency-arcade/core/game/duel";
import type { Outcome, Phase, Round } from "@fluency-arcade/core/game/types";
import type { PackShell } from "@fluency-arcade/core/packs/types";

/** What a minigame's controls, in the strip under the prompt, are given. */
export interface ControlsProps {
  round: Round;
  phase: Phase;
  outcome: Outcome | null;
  onSubmit: (answer: string) => void;
}

/** What a minigame that draws the whole board under the HUD is given, while a round is on. */
export interface PlayAreaProps {
  state: DuelState;
  pack: PackShell;
  fuseLit: number;
  /** `itemId` is the item the answer is for, when the player chose it (Matching pairs). */
  onSubmit: (answer: string, itemId?: string) => void;
  /** Listening: the round's word has been said once, so its fuse starts. */
  onSpoken: () => void;
}
