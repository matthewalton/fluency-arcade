/**
 * Pure duel state machine shared by every minigame.
 *
 * Outcomes are expressed as "whose heart broke" rather than "was the answer
 * right", so versus feeds in server-decided outcomes (the rival answered
 * first → loser: "you", nobody right → loser: null) through the same reducer
 * (ADR 0002, 0012).
 */
import { fuseForStage, RULES } from "../config/game.ts";
import { afterPairing, type AnimatingPair, tileState } from "./matchBoard.ts";
import type {
  Miss,
  Outcome,
  Phase,
  PlayedRound,
  Reason,
  Round,
  Side,
} from "./types.ts";

export interface DuelState {
  /** Versus: no stages, scores, combos or comebacks, and the duel ends when either side runs out of hearts. */
  versus: boolean;
  phase: Phase;
  stage: number;
  score: number;
  combo: number;
  /** The account's best score; null for a guest, who has none (ADR 0008). */
  best: number | null;
  newBest: boolean;
  /** A practice duel: only missed items, and no best score is kept or shown. */
  practice: boolean;
  /** A daily challenge: how many items it asks. The duel ends once all are asked, and keeps no best score. Null otherwise. */
  dailyTotal: number | null;
  /**
   * Ids of items whose last outcome for this duel's prompt kind was a miss,
   * still open for a comeback this duel. Null for a guest, who gets none.
   */
  lastMissed: string[] | null;
  hearts: Record<Side, number>;
  maxHearts: number;
  fuseMs: number;
  round: Round;
  /** The latest outcome. On a Matching pairs board that goes on, it stays while playing until its pair stops animating. */
  outcome: Outcome | null;
  /** Matching pairs: the pairs still animating, oldest first. Their tiles can't be picked. */
  animating: AnimatingPair[];
  /** `fxKey` of the heart of yours whose break is still showing; 0 for none. A later right pair doesn't cut it short. */
  hurtKey: number;
  /** Increments on every outcome; components key effects on it. */
  fxKey: number;
  /** Beats left in the countdown; 0 shows GO. */
  count: number;
  /** Every round played this duel, oldest first: the round log, and the review list's source. */
  rounds: PlayedRound[];
  /** Controller clock (ms) when the first prompt showed, and when the current one did. */
  startedAt: number;
  roundShownAt: number;
  /** Listening: whether the round's word has been spoken once; its fuse waits until then. True for every other round. */
  promptSpoken: boolean;
}

/**
 * Timed actions carry `at`, the controller's clock in ms (performance.now in
 * solo), so the reducer stays pure.
 */

export type DuelAction =
  | { type: "loadBest"; best: number | null }
  | { type: "loadLastMissed"; itemIds: string[] | null }
  | { type: "countdown" }
  | { type: "tick" }
  /** `fuseMs` is set by the versus server; solo takes it from the stage. */
  | { type: "start"; round: Round; at: number; fuseMs?: number }
  /**
   * `loser` is null when no heart breaks (versus: nobody answered right).
   * `round` is versus's decided round, now carrying the answers it was dealt without,
   * or Matching pairs' round for the pair the player chose. A pairing leaves a board that goes on playing.
   */
  | {
      type: "resolve";
      loser: Side | null;
      reason: Reason;
      given?: string;
      at: number;
      round?: Round;
    }
  /** `forfeit`: versus, the other player left mid-match, so the duel ends wherever it is. */
  /** Matching pairs: this animating pair is over. */
  | { type: "pairDone"; key: number }
  | { type: "gameOver"; forfeit?: boolean }
  /** Listening: the round's word has been spoken for the first time, so its fuse starts. */
  | { type: "spoken" }
  | { type: "next"; round: Round; at: number; fuseMs?: number };

/** The rounds the player lost, for the review list at game over. */
export function missesOf(rounds: PlayedRound[]): Miss[] {
  return rounds.filter((r): r is Miss => r.reason !== "correct");
}

/** Whether a daily challenge has asked all of its items, win or lose: it counts as done. */
export function isDailyDone(state: DuelState): boolean {
  return state.dailyTotal != null && state.rounds.length >= state.dailyTotal;
}

/**
 * The items last missed once these rounds are played, oldest first: a miss
 * adds its item, a right answer takes it out. Lets play again carry on
 * without reloading word history.
 */
function afterRounds(lastMissed: string[], rounds: PlayedRound[]): string[] {
  const missed = new Set(lastMissed);

  for (const r of rounds) {
    if (r.reason === "correct") {
      missed.delete(r.round.itemId);
    } else {
      missed.add(r.round.itemId);
    }
  }

  return [...missed];
}

/** What kind of duel: a practice duel (only missed items, no best) or versus (ADR 0012); solo by default. */
export interface DuelKind {
  practice?: boolean;
  versus?: boolean;
  dailyTotal?: number | null;
}

export function initialDuel(
  sample: Round,
  { practice = false, versus = false, dailyTotal = null }: DuelKind = {},
): DuelState {
  return {
    versus,
    phase: "idle",
    stage: 1,
    score: 0,
    combo: 0,
    best: null,
    newBest: false,
    practice,
    dailyTotal,
    lastMissed: null,
    hearts: { you: RULES.startHearts, rival: RULES.startHearts },
    maxHearts: RULES.startHearts,
    fuseMs: fuseForStage(1),
    round: sample,
    outcome: null,
    animating: [],
    hurtKey: 0,
    fxKey: 0,
    count: RULES.countdownFrom,
    rounds: [],
    startedAt: 0,
    roundShownAt: 0,
    promptSpoken: true,
  };
}

export function duelReducer(state: DuelState, action: DuelAction): DuelState {
  switch (action.type) {
    case "loadBest":
      return { ...state, best: action.best };

    case "loadLastMissed":
      return { ...state, lastMissed: action.itemIds };

    // A fresh duel waits behind the countdown; the prompt stays hidden.
    case "countdown":
      if (state.phase !== "idle" && state.phase !== "gameOver") {
        return state;
      }

      return {
        ...initialDuel(state.round, state),
        best: state.best,
        lastMissed:
          state.lastMissed && afterRounds(state.lastMissed, state.rounds),
        phase: "countdown",
        fxKey: state.fxKey,
      };

    case "tick":
      if (state.phase !== "countdown" || state.count === 0) {
        return state;
      }

      return { ...state, count: state.count - 1 };

    case "start":
      if (state.phase !== "countdown") {
        return state;
      }

      return {
        ...initialDuel(action.round, state),
        best: state.best,
        lastMissed: state.lastMissed,
        phase: "playing",
        fxKey: state.fxKey,
        fuseMs: action.fuseMs ?? fuseForStage(1),
        startedAt: action.at,
        roundShownAt: action.at,
        promptSpoken: !action.round.spoken,
      };

    case "resolve": {
      if (state.phase !== "playing") {
        return state;
      }

      const { versus } = state;
      const { board } = state.round;
      // The board as it stands, whatever the round the pick was made from carried.
      const round = board
        ? { ...(action.round ?? state.round), board }
        : (action.round ?? state.round);
      const pairing =
        board && action.reason !== "timeout" ? action.reason : null;

      // A tile still animating, or gone, is never counted twice.
      if (board && pairing) {
        const free = (itemId: string, side: "word" | "meaning") =>
          tileState(board, state.animating, false, itemId, side) === "free";
        const meaning = board.pairs.find(
          (p) => p.meaning.text === action.given,
        );

        if (
          !free(round.itemId, "word") ||
          (meaning && !free(meaning.itemId, "meaning"))
        ) {
          return state;
        }
      }

      const hearts = { ...state.hearts };

      if (action.loser) {
        hearts[action.loser] = Math.max(0, hearts[action.loser] - 1);
      }

      let { score, combo } = state;
      let points = 0;

      if (versus) {
        // Versus keeps no score.
      } else if (action.loser === "rival") {
        combo += 1;
        points =
          RULES.pointsPerHit * round.tier * Math.min(combo, RULES.comboCap);
        score += points;
      } else {
        combo = 0;
      }

      // One comeback per item per duel.
      const comeback =
        !versus &&
        action.loser === "rival" &&
        !!state.lastMissed?.includes(round.itemId);
      const lastMissed =
        comeback && state.lastMissed
          ? state.lastMissed.filter((id) => id !== round.itemId)
          : state.lastMissed;

      // A Matching pairs board is one stage: cleared when its last pair locks in, not by rival hearts.
      const boardCleared =
        round.board != null &&
        action.reason === "correct" &&
        round.board.locked.length + 1 >= round.board.pairs.length;
      const stageCleared =
        !versus && (round.board ? boardCleared : hearts.rival === 0);

      if (stageCleared) {
        score += RULES.stageBonus;
      }

      const lastItem =
        state.dailyTotal != null && state.rounds.length + 1 >= state.dailyTotal;
      const gameOver =
        hearts.you === 0 || lastItem || (versus && hearts.rival === 0);
      const newBest =
        gameOver &&
        !state.practice &&
        state.dailyTotal == null &&
        state.best != null &&
        score > state.best;
      const played: PlayedRound = {
        round,
        reason: action.reason,
        given: action.given,
        answerMs:
          action.reason === "timeout"
            ? null
            : Math.max(0, action.at - state.roundShownAt),
        atMs: Math.max(0, action.at - state.startedAt),
        stage: state.stage,
      };

      const fxKey = state.fxKey + 1;
      const animating: AnimatingPair[] = pairing
        ? [
            ...state.animating,
            {
              key: fxKey,
              itemId: round.itemId,
              reason: pairing,
              given: action.given,
              points,
              doneAt: action.at + RULES.hitPauseMs,
            },
          ]
        : state.animating;
      // A board that goes on never stops taking picks: the pair is scored and logged now, and animates on its own.
      const boardGoesOn = pairing != null && !stageCleared && !gameOver;
      const hurtKey =
        action.loser === "you" ? fxKey : boardGoesOn ? state.hurtKey : 0;

      // Even the last miss is held on screen first, so the player sees the answer.
      const resolved: DuelState = {
        ...state,
        phase: "resolving",
        round,
        rounds: [...state.rounds, played],
        hearts,
        score,
        combo,
        best: newBest ? score : state.best,
        newBest,
        lastMissed,
        outcome: {
          loser: action.loser,
          reason: action.reason,
          points,
          stageCleared,
          comeback,
          gameOver,
          given: action.given,
        },
        animating,
        hurtKey,
        fxKey,
      };

      if (!boardGoesOn || !board) {
        return resolved;
      }

      return {
        ...resolved,
        phase: "playing",
        round: afterPairing(round, board, pairing),
        roundShownAt: action.at,
      };
    }

    case "pairDone": {
      const latest = action.key === state.fxKey;

      // The pair that ended its board, or the duel, is held with the outcome.
      if (latest && state.phase !== "playing") {
        return state;
      }

      if (!state.animating.some((a) => a.key === action.key)) {
        return state;
      }

      return {
        ...state,
        animating: state.animating.filter((a) => a.key !== action.key),
        outcome: latest ? null : state.outcome,
      };
    }

    case "spoken":
      if (state.phase !== "playing" || state.promptSpoken) {
        return state;
      }

      return { ...state, promptSpoken: true };

    case "gameOver":
      if (action.forfeit && state.versus && state.phase !== "gameOver") {
        return { ...state, phase: "gameOver" };
      }

      if (state.phase !== "resolving" || !state.outcome?.gameOver) {
        return state;
      }

      return { ...state, phase: "gameOver" };

    // A cleared stage takes effect with the next prompt, so the band can still
    // show the full stage bar.
    case "next": {
      if (state.phase !== "resolving" || state.outcome?.gameOver) {
        return state;
      }

      if (!state.outcome?.stageCleared) {
        return {
          ...state,
          phase: "playing",
          round: action.round,
          outcome: null,
          animating: [],
          hurtKey: 0,
          roundShownAt: action.at,
          promptSpoken: !action.round.spoken,
          fuseMs: action.fuseMs ?? state.fuseMs,
        };
      }

      const stage = state.stage + 1;

      return {
        ...state,
        phase: "playing",
        round: action.round,
        outcome: null,
        animating: [],
        hurtKey: 0,
        roundShownAt: action.at,
        promptSpoken: !action.round.spoken,
        stage,
        fuseMs: fuseForStage(stage),
        hearts: { ...state.hearts, rival: state.maxHearts },
      };
    }
  }
}
