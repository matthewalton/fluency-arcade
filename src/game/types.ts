import type { ComponentType } from "react";

import type {
  Item,
  LanguageInfo,
  LanguagePack,
  TextDirection,
} from "@/packs/types";

import type { Account } from "../features/account/useAccount";
import type { VersusBandView } from "../features/versus/versusBand";
import type { DuelState } from "./duel";
import type { AnimatingPair } from "./matchBoard";
import type { MinigameId, RoundMinigameId } from "./minigames/shared/ids";

/** A piece of text plus the language attributes it must be rendered with. */
export interface LangText {
  text: string;
  lang: string;
  dir: TextDirection;
  wordBreak?: LanguageInfo["wordBreak"];
  /** A target-language word's reading, shown in small text under it; none for most words (`WordItem.reading`). */
  reading?: string;
}

export function langText(info: LanguageInfo, text: string): LangText {
  return { text, lang: info.code, dir: info.dir, wordBreak: info.wordBreak };
}

/** An item's main target-language form as shown, with its reading if it is a word that has one. */
export function targetText(info: LanguageInfo, item: Item): LangText {
  const t = langText(info, item.target);

  return item.kind === "word" && item.reading
    ? { ...t, reading: item.reading }
    : t;
}

/** The language a round is answered in: its attributes, its name, and its script and keyboard names (for the keyboard tip). */
export type AnswerLang = Pick<
  LanguageInfo,
  "code" | "dir" | "wordBreak" | "name" | "script" | "keyboards"
>;

export function answerLang({
  code,
  dir,
  wordBreak,
  name,
  script,
  keyboards,
}: LanguageInfo): AnswerLang {
  return { code, dir, wordBreak, name, script, keyboards };
}

/**
 * One prompt, produced by a minigame. Everything the shared board, hearts,
 * scoring and effects need is here, so they never know which minigame runs.
 */
export interface Round {
  /** The item this round tests; word history is kept per item id. */
  itemId: string;
  /** The prompt asked: the word's id in Word Strike, the gap's id in Gap Guard. */
  promptId: string;
  /** The item's tier, 1 to 3; a right answer is worth points times this (ADR 0009). */
  tier: number;
  promptKind: PromptKind;
  /** Short instruction for the round; Word Strike shows it as the input placeholder. */
  hint: string;
  prompt: LangText;
  /** For gap prompts: text before and after the blank. */
  gap?: { before: string; after: string };
  /** Translation line under the prompt. */
  translation?: LangText;
  /** Accepted answers (strict match via the pack's matching settings). */
  accepted: string[];
  /** Correct answer as shown after a miss. */
  reveal: LangText;
  /** Language the player answers in (sets `lang` on the input); Sentence building's tiles also break lines by it. */
  answerLang: AnswerLang;
  /** For choice minigames; Sentence building's tiles. */
  options?: string[];
  /** Multiple choice: each target-language option's reading, by its text; options without one are left out. */
  readings?: Partial<Record<string, string>>;
  /** Sentence building: the punctuation that opens and ends the sentence, fixed around the tiles. Part of the prompt, so versus shows it before the result. */
  edges?: { start: string; end: string };
  /** Sentence building: the tiles join without spaces (the gap's sentence lists its `tiles`). */
  joined?: true;
  /** Listening: the prompt is spoken, never written, until the round is over, and the fuse waits until it has been said once. */
  spoken?: boolean;
  /**
   * Matching pairs: the board this round is dealt on. The round itself asks
   * the board's lead pair; the player may pair any of its tiles. A board is
   * one stage with one fuse for all its pairs.
   */
  board?: MatchBoard;
  /**
   * Versus Matching pairs: the board's tiles as both browsers see them, in
   * place of `board`. Each has an opaque key and its text; which tiles pair
   * is known only to the server.
   */
  tiles?: BoardTile[];
}

/** A tile on a versus Matching pairs board. */
export interface BoardTile {
  key: string;
  side: "word" | "meaning";
  text: LangText;
}

/** One pair on a Matching pairs board: a word tile (dark) and its meaning tile (light). */
export interface MatchPair {
  itemId: string;
  tier: number;
  word: LangText;
  meaning: LangText;
}

/** A Matching pairs board: its pairs, the grid order of its tiles, and the pairs already locked in. */
export interface MatchBoard {
  /** Tells boards apart: the board's one fuse runs from when it is dealt, whatever the pairs on it do. */
  id: string;
  pairs: MatchPair[];
  tiles: { itemId: string; side: "word" | "meaning" }[];
  /** Item ids of the pairs that have left the board. */
  locked: string[];
}

export type Direction = "toTarget" | "toBase";

/** Matching pairs' prompt kinds, so the Wordbook can tell it from Word Strike; it asks matchToTarget, and only older duels have matchToBase. */
type MatchKind = "matchToTarget" | "matchToBase";

/** How a prompt asks about its item: translate either way, fill a gap, pair it on a board, or type it as shown (Typing race). */
export type PromptKind = Direction | "gap" | MatchKind | "typing";

/** Which tiers a duel draws from: Easy tier 1, Normal tiers 1–2, Hard every tier (ADR 0009). */
export type Difficulty = "easy" | "normal" | "hard";

export interface MinigameOptions {
  direction: Direction;
  difficulty: Difficulty;
}

/**
 * "idle" is the ready screen with START; "countdown" runs 3, 2, 1, GO.
 * "resolving" holds an outcome on screen, including the last miss before game over.
 */
export type Phase = "idle" | "countdown" | "playing" | "resolving" | "gameOver";

export type Side = "you" | "rival";
export type Reason = "correct" | "wrong" | "timeout";

export interface Outcome {
  /** Whose heart broke; null when none did (versus: nobody answered right). */
  loser: Side | null;
  reason: Reason;
  /** Points gained by this outcome (0 on a loss), excluding stage bonus. */
  points: number;
  stageCleared: boolean;
  /** A right answer to an item the account last missed (a comeback). */
  comeback: boolean;
  gameOver: boolean;
  /** What the player picked/typed, for choice highlighting. */
  given?: string;
}

/** One round played this duel, kept for the round log and the review list. */
export interface PlayedRound {
  round: Round;
  reason: Reason;
  /** What the player typed or picked; absent on a timeout. */
  given?: string;
  /** Time from the prompt showing to the answer; null on a timeout. */
  answerMs: number | null;
  /** When the round resolved, in ms since the duel's first prompt showed. */
  atMs: number;
  stage: number;
  /** Gauntlet: the minigame that dealt this round; a run mixes them. */
  game?: RoundMinigameId;
}

/** A round the player lost, shown in the review list at game over. */
export type Miss = PlayedRound & { reason: Exclude<Reason, "correct"> };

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

/** A duel's draw order of rounds. */
export interface RoundDraw {
  /** Deals the next round. */
  next: () => Round;
  /** Works these missed items (ids) in early from now on; see `drawOrder`. */
  workIn: (missedItemIds: readonly string[]) => void;
  /** Told how a round resolved before the next one is dealt (Matching pairs locks right pairs in). */
  settle?: (round: Round, reason: Reason) => void;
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
 * neither for one the Study area doesn't offer (Listening, for now).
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
  /** The player types each answer, in the round's answer language: its keyboard matters (`src/lib/script.ts`). */
  typesAnswers?: true;
  /** Whether the pack has anything for this minigame to ask; its card hides otherwise. */
  hasContent: (pack: LanguagePack) => boolean;
  /** Static picture of a round, shown on its minigame card and the hub. */
  Preview: ComponentType<ShowcaseProps>;
  /** The three illustrated steps in the how-to panel. */
  HowTo: ComponentType<ShowcaseProps>;
}

interface MinigameRules extends MinigameBasics<RoundMinigameId> {
  /** Deterministic sample shown on the idle screen. */
  sampleRound: (pack: LanguagePack, opts: MinigameOptions) => Round;
  /**
   * Starts a duel's draw order. No prompt comes back until the whole pool has
   * been dealt; an account's missed items are worked in early (ADR 0010).
   */
  startDraw: (pack: LanguagePack, opts: MinigameOptions) => RoundDraw;
  /** The round for the item the player chose, when the minigame lets them choose (Matching pairs). */
  pickRound?: (round: Round, itemId: string) => Round;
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
