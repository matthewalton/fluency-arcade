import type { VersusBandView } from "@fluency-arcade/core/features/versus/versusBand";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import type { AnimatingPair } from "@fluency-arcade/core/game/matchBoard";
import type {
  MinigameId,
  RoundMinigameId,
} from "@fluency-arcade/core/game/minigames/shared/ids";
import type {
  Difficulty,
  MinigameOptions,
  Outcome,
  Phase,
  Round,
  RoundDraw,
  RoundRules,
} from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import type { ComponentType } from "react";

import type { Account } from "../features/account/useAccount";

/** Props for a minigame's title-screen preview and how-to steps. */
export interface ShowcaseProps {
  pack: LanguagePack;
  opts: MinigameOptions;
}

export interface ControlsProps {
  pack: LanguagePack;
  round: Round;
  /** Matching pairs: the pairs still animating. */
  animating?: readonly AnimatingPair[];
  phase: Phase;
  outcome: Outcome | null;
  /** `itemId` is the item the answer is for, when the player chose it (Matching pairs). */
  onSubmit: (answer: string, itemId?: string) => void;
  /** Versus: this player answered wrong and is out of the round. */
  locked?: boolean;
}

/** Props for a minigame that draws the whole board under the header while a round is on. */
export interface PlayAreaProps {
  state: DuelState;
  pack: LanguagePack;
  fuseLit: number;
  onSubmit: (answer: string) => void;
  /** Listening: the round's word has been said once, so its fuse starts. Versus starts it by the server's clock instead. */
  onSpoken: () => void;
  /** Versus: this player answered and the options stay frozen until the round's result arrives. */
  locked?: boolean;
  /** Versus: the band shown in place of the play area's own outcome (who struck first, nobody right, or out of the round); null while there is none. */
  band?: VersusBandView | null;
}

/**
 * How a minigame takes answers: controls in the strip under the shared prompt,
 * or its own play area in place of both. Neither shows at game over.
 */
interface StripView {
  Controls: ComponentType<ControlsProps>;
  PlayArea?: never;
}

interface PlayAreaView {
  PlayArea: ComponentType<PlayAreaProps>;
  Controls?: never;
}

/**
 * A minigame module. It only produces rounds and renders where they are
 * answered; hearts, scoring, fuse and effects are shared and live in the duel
 * engine.
 */
export type Minigame =
  StripMinigame | (MinigameRules & PracticeRules & PlayAreaView);

/** A minigame answered in the strip under the shared prompt. */
export type StripMinigame = MinigameRules & Practised & StripView;

/**
 * How a minigame deals a practice duel of an account's missed items, or
 * neither for one practice doesn't offer (Listening, for now).
 */
type PracticeRules =
  Practised | { practiceItems?: never; startPracticeDraw?: never };

interface Practised {
  /** The missed items (ids) this minigame can ask, any tier: a practice duel's pool. */
  practiceItems: (
    pack: LanguagePack,
    missedItemIds: readonly string[],
  ) => string[];
  /**
   * Starts a practice duel's draw order: only these items (from
   * `practiceItems`), any tier, shuffled with no repeat until all are dealt.
   */
  startPracticeDraw: (
    pack: LanguagePack,
    opts: MinigameOptions,
    itemIds: readonly string[],
  ) => RoundDraw;
}

/** What every minigame has, whatever it plays: its card, settings and how-to. */
interface MinigameBasics<Id extends MinigameId> {
  id: Id;
  /** Whether the base/target direction toggle applies. Keep in step with `FIXED_DIRECTION_MINIGAMES` in `minigames/ids.ts`. */
  usesDirection: boolean;
  /** Whether the difficulty switch applies. */
  usesDifficulty: boolean;
  /** The player types each answer, in the round's answer language: its keyboard matters (`packages/core/src/lib/script.ts`). */
  typesAnswers?: true;
  /** Whether the pack has anything for this minigame to ask; its card hides otherwise. */
  hasContent: (pack: LanguagePack) => boolean;
  /** Static picture of a round, shown on its minigame card and the hub. */
  Preview: ComponentType<ShowcaseProps>;
  /** The three illustrated steps in the how-to panel. */
  HowTo: ComponentType<ShowcaseProps>;
}

interface MinigameRules extends MinigameBasics<RoundMinigameId>, RoundRules {
  Screen?: never;
}

/** Props for a minigame that runs its own screen in place of a duel. */
export interface MinigameScreenProps {
  pack: LanguagePack;
  difficulty: Difficulty;
  account: Account;
  onMenu: () => void;
  /** Opens the sign-in dialog for a guest's coach tip. */
  onOpenSignIn: () => void;
}

/**
 * A minigame that runs its own screen instead of a duel of rounds, with no
 * hearts, stages or fuse (Typing race). It has no practice duel, and the
 * Gauntlet and versus never deal it.
 */
export interface ScreenMinigame extends MinigameBasics<"typing-race"> {
  Screen: ComponentType<MinigameScreenProps>;
  practiceItems?: never;
}

/** Any minigame in the registry: one dealt in rounds, or one with its own screen. */
export type AnyMinigame = Minigame | ScreenMinigame;

/** Whether the minigame is dealt in rounds, as a duel, the Gauntlet and versus need. */
export const isRoundMinigame = (m: AnyMinigame): m is Minigame =>
  m.Screen === undefined;
