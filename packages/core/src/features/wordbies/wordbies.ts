/**
 * A Wordbies run's rules (#595): Wordbies walk in carrying words, the player
 * types translations to knock them out before they reach Stik. Plain
 * functions, the same in every app; relative imports keep it loadable by
 * `node --test`.
 */
import { RULES, WORDBIES, WORDBIES_ID } from "../../config/game.ts";
import type { PlayedRound, Round } from "../../game/types.ts";
import { knockoutPoints } from "./wordbiesHints.ts";
import { tagLevelAt } from "./wordbiesTags.ts";

/** One wave: how many Wordbies it sends, how long each walks to Stik, and the time between two setting off. */
export interface Wave {
  size: number;
  walkMs: number;
  spawnGapMs: number;
}

/** Wave `n` (from 1): more Wordbies each wave, walking faster and closer together, down to the floors. */
export function waveOf(n: number): Wave {
  const steps = n - 1;

  return {
    size: WORDBIES.firstWave + steps * WORDBIES.waveStep,
    walkMs: Math.max(
      WORDBIES.walkFloorMs,
      WORDBIES.walkMs - steps * WORDBIES.walkStepMs,
    ),
    spawnGapMs: Math.max(
      WORDBIES.spawnFloorMs,
      WORDBIES.spawnGapMs - steps * WORDBIES.spawnStepMs,
    ),
  };
}

/** One Wordbie on screen: the round it carries, when it set off and how long its walk to Stik takes. */
export interface Wordbie {
  /** Unique in the run, so the scene keeps each one's sprite. */
  id: number;
  round: Round;
  spawnAt: number;
  walkMs: number;
  /** How many tag heights its word tag sits above the lowest, so it doesn't cover a close neighbour's (`tagLevelAt`). */
  tagLevel: number;
}

/** An account's Wordbies best in a pack, from its best scores there; 0 before its first run. */
export const wordbiesBest = (
  bests: Readonly<Record<string, number>>,
): number => (Object.hasOwn(bests, WORDBIES_ID) ? bests[WORDBIES_ID] : 0);

/** When a Wordbie reaches Stik. */
export const arrivesAt = (w: Wordbie) => w.spawnAt + w.walkMs;

/** A Wordbie just knocked out, where it stood, while its knockout frames play. */
export interface Fallen {
  wordbie: Wordbie;
  at: number;
}

/** A Wordbie that just reached Stik (`at`), held there while its answer shows on a red tag. */
export type Reached = Fallen;

/**
 * "idle" is the ready screen with START; "countdown" runs 3, 2, 1, GO; a run
 * plays until the hearts run out.
 */
export type WordbiesPhase = "idle" | "countdown" | "playing" | "gameOver";

export interface WordbiesState {
  phase: WordbiesPhase;
  /** The countdown's number; 0 is GO. */
  count: number;
  hearts: number;
  /** The wave on now, from 1; during the WAVE band, the one about to set off. */
  wave: number;
  /** Wordbies this wave has sent so far. */
  sent: number;
  /** Wordbies knocked out this wave, for the wave bar. */
  knocked: number;
  /** When the next Wordbie may set off. */
  nextSpawnAt: number;
  /** The WAVE band shows until this time; null when it isn't showing. */
  bandUntil: number | null;
  /** When the tab was hidden, pausing the run; null while it plays. */
  pausedAt: number | null;
  /** When the run last came back from a pause; null if it never paused. */
  resumedAt: number | null;
  /** One point for each Wordbie knocked out before its tag showed a letter (`knockoutPoints`). */
  score: number;
  /** When the run's first moment of play was, on the run clock. */
  startedAt: number;
  walking: Wordbie[];
  fallen: Fallen[];
  reached: Reached[];
  /** The run clock's last beat: the word tags show their letters as of it. */
  clockAt: number;
  /** A wrong answer locks the input until this time. */
  stunUntil: number;
  /** Each round as word history keeps it: a knockout is right, a Wordbie that reached Stik too slow. */
  rounds: PlayedRound[];
  nextId: number;
  /** The account's best score; null for a guest, who has none (ADR 0008). */
  best: number | null;
  newBest: boolean;
  /** Counts each heart lost, so the heart break and Stik's wince replay. */
  hurtKey: number;
  /** Counts each wrong answer, so the input's shake replays. */
  wrongKey: number;
}

export type WordbiesAction =
  /** START, or play again after game over. */
  | { type: "countdown" }
  | { type: "tick" }
  /** GO: the first moment the player can type. */
  | { type: "start"; at: number }
  /** A Wordbie sets off carrying `round`. */
  | { type: "spawn"; round: Round; at: number }
  /** The run clock moved on: Wordbies whose walk is over reach Stik. */
  | { type: "clock"; at: number }
  /** An answer typed and entered: `hit` is the Wordbie it knocks out (`wordbieHit`), or null when it matches none. */
  | { type: "answer"; hit: number | null; given: string; at: number }
  /** The tab was hidden: Wordbies stop and nothing arrives. */
  | { type: "pause"; at: number }
  /** The tab is visible again: every time on the run clock moves on by the pause. */
  | { type: "resume"; at: number };

/**
 * How long a Wordbie had walked when the run last came back from a pause; 0
 * if it set off since, or the run never paused. The scene starts its CSS walk
 * this far in, so the walk matches the run clock whatever a hidden tab did.
 */
export const walkedAtResume = (state: WordbiesState, w: Wordbie): number =>
  state.resumedAt === null ? 0 : Math.max(0, state.resumedAt - w.spawnAt);

/** Whether the run is playing and not paused. */
const live = (state: WordbiesState) =>
  state.phase === "playing" && state.pausedAt === null;

export function initialWordbies(best: number | null = null): WordbiesState {
  return {
    phase: "idle",
    count: RULES.countdownFrom,
    hearts: WORDBIES.hearts,
    wave: 1,
    sent: 0,
    knocked: 0,
    nextSpawnAt: 0,
    bandUntil: null,
    pausedAt: null,
    resumedAt: null,
    score: 0,
    startedAt: 0,
    walking: [],
    fallen: [],
    reached: [],
    clockAt: 0,
    stunUntil: 0,
    rounds: [],
    nextId: 1,
    best,
    newBest: false,
    hurtKey: 0,
    wrongKey: 0,
  };
}

/**
 * Whether a Wordbie should set off at `at`: during play, while the wave has
 * more to send and the scene has room, a spawn gap after the last one (or
 * once the WAVE band is over: the wave's first sets off then).
 */
export function spawnDue(state: WordbiesState, at: number): boolean {
  return (
    live(state) &&
    state.sent < waveOf(state.wave).size &&
    state.walking.length < WORDBIES.maxOnScreen &&
    at >= state.nextSpawnAt
  );
}

/** Once the wave's last Wordbie is gone, the next wave's band shows, and that wave sets off when it ends. */
function waveCleared(state: WordbiesState, at: number): WordbiesState {
  if (
    state.phase !== "playing" ||
    state.sent < waveOf(state.wave).size ||
    state.walking.length > 0
  ) {
    return state;
  }

  const bandUntil = at + WORDBIES.waveBandMs;

  return {
    ...state,
    wave: state.wave + 1,
    sent: 0,
    knocked: 0,
    bandUntil,
    nextSpawnAt: bandUntil,
  };
}

/** The run ends at 0 hearts; a score over the account's best is its new best. */
function ended(state: WordbiesState): WordbiesState {
  if (state.hearts > 0) {
    return state;
  }

  const newBest = state.best != null && state.score > state.best;

  return {
    ...state,
    phase: "gameOver",
    best: newBest ? state.score : state.best,
    newBest,
  };
}

/** Every Wordbie whose walk is over by `at` reaches Stik, earliest first, each taking a heart until none are left. */
function arrive(state: WordbiesState, at: number): WordbiesState {
  const arrived = state.walking
    .filter((w) => arrivesAt(w) <= at)
    // `filter` makes a new array, so `sort` leaves the run's list alone
    // (React Native's Hermes has no `toSorted`).
    .sort((a, b) => arrivesAt(a) - arrivesAt(b))
    .slice(0, state.hearts);

  if (arrived.length === 0) {
    return state;
  }

  return ended({
    ...state,
    hearts: state.hearts - arrived.length,
    walking: state.walking.filter((w) => !arrived.includes(w)),
    reached: [
      ...state.reached,
      ...arrived.map((wordbie) => ({ wordbie, at: arrivesAt(wordbie) })),
    ],
    rounds: [
      ...state.rounds,
      ...arrived.map((w) => ({
        round: w.round,
        reason: "timeout" as const,
        answerMs: null,
        atMs: arrivesAt(w) - state.startedAt,
        stage: state.wave,
      })),
    ],
    hurtKey: state.hurtKey + 1,
  });
}

/** Knocks out Wordbie `hit` with `given`; a wrong answer (none hit) locks the input for the stun instead. Ignored while stunned. */
function answer(
  state: WordbiesState,
  { hit, given, at }: { hit: number | null; given: string; at: number },
): WordbiesState {
  const wordbie = state.walking.find((w) => w.id === hit);

  if (!live(state) || at < state.stunUntil) {
    return state;
  }

  if (!wordbie) {
    return {
      ...state,
      stunUntil: at + WORDBIES.stunMs,
      wrongKey: state.wrongKey + 1,
    };
  }

  return waveCleared(
    {
      ...state,
      score: state.score + knockoutPoints(wordbie, at),
      knocked: state.knocked + 1,
      walking: state.walking.filter((w) => w !== wordbie),
      fallen: [...state.fallen, { wordbie, at }],
      rounds: [
        ...state.rounds,
        {
          round: wordbie.round,
          reason: "correct",
          given,
          answerMs: at - wordbie.spawnAt,
          atMs: at - state.startedAt,
          stage: state.wave,
        },
      ],
    },
    at,
  );
}

/** The clock at `at`: knockouts whose frames are over and miss tags whose time is up are cleared, and Wordbies whose walk is over reach Stik. */
function clock(state: WordbiesState, at: number): WordbiesState {
  const bandOver = state.bandUntil !== null && at >= state.bandUntil;

  return waveCleared(
    arrive(
      {
        ...state,
        clockAt: at,
        fallen: state.fallen.filter((f) => at - f.at < WORDBIES.knockoutMs),
        reached: state.reached.filter((r) => at - r.at < WORDBIES.missTagMs),
        bandUntil: bandOver ? null : state.bandUntil,
      },
      at,
    ),
    at,
  );
}

/** Back from a pause: every time still ahead, and the run's start, move on by its length, so the run carries on where it stopped. */
function resume(state: WordbiesState, at: number): WordbiesState {
  if (state.pausedAt === null) {
    return state;
  }

  const d = at - state.pausedAt;

  return {
    ...state,
    pausedAt: null,
    resumedAt: at,
    startedAt: state.startedAt + d,
    nextSpawnAt: state.nextSpawnAt + d,
    stunUntil: state.stunUntil + d,
    bandUntil: state.bandUntil === null ? null : state.bandUntil + d,
    walking: state.walking.map((w) => ({ ...w, spawnAt: w.spawnAt + d })),
    clockAt: state.clockAt + d,
    fallen: state.fallen.map((f) => ({ ...f, at: f.at + d })),
    reached: state.reached.map((r) => ({ ...r, at: r.at + d })),
  };
}

export function wordbiesReducer(
  state: WordbiesState,
  action: WordbiesAction,
): WordbiesState {
  switch (action.type) {
    case "countdown":
      return { ...initialWordbies(state.best), phase: "countdown" };
    case "tick":
      return { ...state, count: state.count - 1 };
    case "start":
      return {
        ...state,
        phase: "playing",
        startedAt: action.at,
        clockAt: action.at,
        nextSpawnAt: action.at,
      };

    case "spawn": {
      const { walkMs } = waveOf(state.wave);

      return {
        ...state,
        sent: state.sent + 1,
        nextSpawnAt: action.at + waveOf(state.wave).spawnGapMs,
        nextId: state.nextId + 1,
        walking: [
          ...state.walking,
          {
            id: state.nextId,
            round: action.round,
            spawnAt: action.at,
            walkMs,
            tagLevel: tagLevelAt(state.walking, action.at, walkMs),
          },
        ],
      };
    }

    case "clock":
      return live(state) ? clock(state, action.at) : state;
    case "answer":
      return answer(state, action);
    case "pause":
      return live(state) ? { ...state, pausedAt: action.at } : state;
    case "resume":
      return resume(state, action.at);

    default: {
      const unhandled: never = action;

      throw new Error(`Unknown action ${JSON.stringify(unhandled)}`);
    }
  }
}
