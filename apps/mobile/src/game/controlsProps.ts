import type { Outcome, Phase, Round } from "@fluency-arcade/core/game/types";

/** What a minigame's controls, in the strip under the prompt, are given. */
export interface ControlsProps {
  round: Round;
  phase: Phase;
  outcome: Outcome | null;
  onSubmit: (answer: string) => void;
}
