/**
 * Gauntlet's plain rules: a run deals a random minigame each round, never
 * the same twice in a row, climbing one difficulty ladder until the hearts
 * run out. No React, so `node --test` can test them.
 */
import { FUSE, GAUNTLET, type GAUNTLET_MODES } from "../../config/game.ts";
import type {
  MinigameId,
  RoundMinigameId,
} from "../../game/minigames/shared/ids.ts";
import type {
  Difficulty,
  Phase,
  PlayedRound,
  Reason,
  Round,
  RoundDraw,
  RoundRules,
} from "../../game/types.ts";
import type { LanguagePack } from "../../packs/types.ts";

/** NORMAL (3 hearts) or ULTRA (1 heart, one miss ends it). */
export type GauntletMode = (typeof GAUNTLET_MODES)[number];

/** A Gauntlet run as the duel reducer keeps it. */
export interface GauntletRun {
  mode: GauntletMode;
  /** Rounds dealt so far, the one being played included: the HUD's ROUND. */
  round: number;
  /** The minigame of the round being played; null before the first. */
  game: RoundMinigameId | null;
  /** The round's start band (its number and game) is showing; the fuse waits. */
  intro: boolean;
}

export const newRun = (mode: GauntletMode): GauntletRun => ({
  mode,
  round: 0,
  game: null,
  intro: false,
});

/**
 * Whether the Single player area offers a run with these minigames (those
 * the pack can play): it needs two it deals in rounds, since a run never
 * deals the same game twice in a row and never deals Typing race.
 */
export const offersGauntlet = (games: readonly MinigameId[]): boolean =>
  games.filter((game) => game !== "typing-race").length >= 2;

export const gauntletHearts = (mode: GauntletMode): number =>
  GAUNTLET.hearts[mode];

/** The difficulty of a run's round (1 is the first): Easy, then Normal after 10 rounds, Difficult after 20. */
export function difficultyAt(round: number): Difficulty {
  if (round > GAUNTLET.normalRounds) {
    return "hard";
  }

  return round > GAUNTLET.easyRounds ? "normal" : "easy";
}

/**
 * A run's round's fuse (1 is the first round): its game's fuse for the
 * ladder's step (Easy is the game's solo start), and through Difficult one `GAUNTLET.hardStepMs` shorter
 * every `GAUNTLET.hardStepRounds` rounds, never below the game's floor.
 */
export function gauntletFuse(game: RoundMinigameId, round: number): number {
  const { soloStartMs, gauntletMs, floorMs } = FUSE[game];
  const difficulty = difficultyAt(round);
  const stepMs = difficulty === "easy" ? soloStartMs : gauntletMs[difficulty];
  const hardSteps =
    difficulty === "hard"
      ? Math.floor(
          (round - GAUNTLET.normalRounds - 1) / GAUNTLET.hardStepRounds,
        )
      : 0;

  return Math.max(floorMs, stepMs - hardSteps * GAUNTLET.hardStepMs);
}

/**
 * How full each step of the HUD's ladder (Easy, Normal, Difficult) is after
 * this many finished rounds, 0 to 1. Difficult has no end, so it is full once
 * reached.
 */
function ladderFill(finished: number): [number, number, number] {
  const share = (from: number, to: number) =>
    Math.min(1, Math.max(0, (finished - from) / (to - from)));

  return [
    share(0, GAUNTLET.easyRounds),
    share(GAUNTLET.easyRounds, GAUNTLET.normalRounds),
    finished >= GAUNTLET.normalRounds ? 1 : 0,
  ];
}

/**
 * The HUD's ladder during a run's `round` (the run's `round`, 0 before the
 * first) in this phase: the step the next round is played at, and how full
 * each step is. The round being played counts once it resolves.
 */
export function ladderAt(
  round: number,
  phase: Phase,
): { step: Difficulty; fill: [number, number, number] } {
  const finished =
    phase === "resolving" || phase === "gameOver"
      ? round
      : Math.max(0, round - 1);

  return { step: difficultyAt(finished + 1), fill: ladderFill(finished) };
}

/** A random game other than the one just played; a lone game repeats rather than leave nothing to deal. */
export function pickGame<G extends string>(
  games: readonly G[],
  last: G | null,
  random: () => number = Math.random,
): G {
  const others = games.filter((g) => g !== last);
  const from = others.length > 0 ? others : games;

  return from[Math.floor(random() * from.length)];
}

/** What the run's draw needs of a minigame. */
type GameSource = Pick<RoundRules, "id" | "startDraw">;

export interface GauntletDraw {
  /** Deals a run's round (1 is the first): its minigame, and that game's next round at the ladder's difficulty. */
  next: (round: number) => { game: RoundMinigameId; round: Round };
  /** Told how the round resolved, before the next one is dealt; a board ends on a wrong pair. */
  settle: (round: Round, reason: Reason) => void;
  /** Works each game's missed items (ids) in early, in every draw it starts from now on too (ADR 0010). */
  workIn: (missedOf: (game: RoundMinigameId) => readonly string[]) => void;
}

/**
 * Starts a run's draw from the minigames that have content for the pack
 * (and, for Listening, a voice). Each game keeps one draw order per
 * difficulty for the whole run, so its items don't repeat until its pool is
 * dealt. A game with nothing to ask at a difficulty sits that step out; if
 * none can deal, the round is dealt at Difficult, which asks every tier.
 */
export function startGauntletDraw(
  pack: LanguagePack,
  games: readonly GameSource[],
  random: () => number = Math.random,
): GauntletDraw {
  /** Each game's draw at each difficulty, keyed by both; a null draw had nothing to ask. */
  const draws = new Map<string, { game: GameSource; draw: RoundDraw | null }>();
  let missedOf: ((game: RoundMinigameId) => readonly string[]) | null = null;
  let last: { game: RoundMinigameId; draw: RoundDraw } | null = null;

  const drawOf = (game: GameSource, difficulty: Difficulty) => {
    const key = `${game.id} ${difficulty}`;

    const found = draws.get(key) ?? { game, draw: start(game, difficulty) };

    draws.set(key, found);

    return found.draw;
  };

  const start = (game: GameSource, difficulty: Difficulty) => {
    let draw: RoundDraw;

    try {
      draw = game.startDraw(pack, {
        direction: GAUNTLET.direction,
        difficulty,
      });
    } catch {
      // An empty pool at this difficulty (drawOrder throws): the game sits it out.
      return null;
    }

    const missed = missedOf?.(game.id);

    if (missed?.length) {
      draw.workIn(missed);
    }

    return draw;
  };

  return {
    next: (round) => {
      for (const difficulty of [difficultyAt(round), "hard"] as const) {
        const able = games.flatMap((game) => {
          const draw = drawOf(game, difficulty);

          return draw ? [{ game: game.id, draw }] : [];
        });

        if (able.length > 0) {
          const id = pickGame(
            able.map((a) => a.game),
            last?.game ?? null,
            random,
          );
          const picked = able.find((a) => a.game === id) ?? able[0];

          last = picked;

          return { game: picked.game, round: picked.draw.next() };
        }
      }

      throw new Error("No minigame can deal a Gauntlet round");
    },
    settle: (round, reason) => {
      // A Gauntlet board is one round: a wrong pair ends it, as its fuse running out would.
      last?.draw.settle?.(
        round,
        round.board && reason === "wrong" ? "timeout" : reason,
      );
    },
    workIn: (missed) => {
      missedOf = missed;

      for (const { game, draw } of draws.values()) {
        const ids = missed(game.id);

        if (draw && ids.length > 0) {
          draw.workIn(ids);
        }
      }
    },
  };
}

/** The minigame missed most this run (wrong or too slow); a tie goes to the one missed last. Null with no misses. */
export function missedMost(
  rounds: readonly PlayedRound[],
): RoundMinigameId | null {
  const misses = new Map<RoundMinigameId, number>();

  for (const r of rounds) {
    if (r.reason !== "correct" && r.game) {
      const count = (misses.get(r.game) ?? 0) + 1;

      // Re-inserted, so the map's order is by latest miss.
      misses.delete(r.game);
      misses.set(r.game, count);
    }
  }

  let most: { game: RoundMinigameId; count: number } | null = null;

  for (const [game, count] of misses) {
    if (count >= (most?.count ?? 0)) {
      most = { game, count };
    }
  }

  return most?.game ?? null;
}

/**
 * A run's rounds, grouped by the minigame that dealt them, each group in
 * play order. Word history keeps each duel to one minigame, so a run goes in
 * as one duel per game it dealt.
 */
export function roundsByGame(
  rounds: readonly PlayedRound[],
): { game: RoundMinigameId; rounds: PlayedRound[] }[] {
  const groups = new Map<RoundMinigameId, PlayedRound[]>();

  for (const r of rounds) {
    if (r.game) {
      groups.set(r.game, [...(groups.get(r.game) ?? []), r]);
    }
  }

  return [...groups].map(([game, played]) => ({ game, rounds: played }));
}
