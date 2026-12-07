/**
 * Arena's deal (#418): each player's next challenge, from their own pack.
 * Formats are mixed (never the same twice in a row), the challenge is rated
 * near the player's Arena rating (#513's challenge ratings), about one in
 * four comes from the player's due cards (#598), most at risk first, and no
 * item comes twice in a match. Plain, so it can be tested with `node --test`.
 */
import { ARENA } from "@fluency-arcade/core/config/game";
import {
  ARENA_MINIGAME_IDS,
  type ArenaMinigameId,
} from "@fluency-arcade/core/game/minigames/shared/ids";
import type { PromptKind } from "@fluency-arcade/core/game/types";

import type { ChallengeRating } from "./challengeRating.ts";

/** The prompt kinds each format asks a challenge in. */
const FORMAT_KINDS = {
  "word-strike": ["toTarget", "toBase"],
  "multiple-choice": ["toTarget", "toBase"],
  listening: ["toBase"],
  "gap-guard": ["gap"],
  "sentence-building": ["gap"],
  "matching-pairs": ["matchToTarget"],
} as const satisfies Record<ArenaMinigameId, readonly PromptKind[]>;

/** What a pack can ask, by format. */
export interface ArenaPools {
  /** Askable word ids. */
  words: readonly string[];
  /** Gap Guard's gap sentences by the item each tests. */
  gaps: ReadonlyMap<string, readonly string[]>;
  /** Short buildable sentences (`ARENA.sentenceWords`) by the item each tests. */
  sentences: ReadonlyMap<string, readonly string[]>;
  /** Whether two words share an answer, so they can't sit on one matching board. */
  clashes: (a: string, b: string) => boolean;
}

/** Where a player's match stands, for the next deal. */
export interface DealState {
  /** The player's Arena rating in their pack. */
  player: number;
  /** The player's due cards, as `itemId:promptKind`, most at risk first. */
  due: readonly string[];
  /** Items already dealt to the player this match. */
  used: Set<string>;
  previous: ArenaMinigameId | null;
  /** Whether the browser has a voice for the pack, so Listening can be dealt. */
  listens: boolean;
  /** Whether a Spike landed on this challenge (#515): it is dealt well above the player's rating, never from their due cards. */
  spike: boolean;
}

/** The ratings a challenge is dealt near: within `band` of `center`. */
interface Target {
  center: number;
  band: number;
}

/** Where `state`'s next challenge is dealt: near the player's rating, or a Spike's window above it. */
function targetOf(state: DealState): Target {
  const { min, max } = ARENA.spikeAbove;

  return state.spike
    ? { center: state.player + (min + max) / 2, band: (max - min) / 2 }
    : { center: state.player, band: ARENA.dealBand };
}

export interface DealtChallenge {
  minigame: ArenaMinigameId;
  promptKind: PromptKind;
  /** The word or gap sentence asked; a matching board's word ids, joined with commas. */
  promptId: string;
  /** The items asked: one, or a matching board's three. */
  itemIds: string[];
  /** The challenge's rating; a board's is its pairs' mean. */
  rating: number;
}

const keyOf = (c: ChallengeRating) => `${c.itemId}:${c.promptKind}`;

const pick = <T>(items: readonly T[], random: () => number): T | undefined =>
  items.at(Math.floor(random() * items.length));

/** The challenges within `band` of `center`; with none, the nearest ones. */
function near(
  challenges: readonly ChallengeRating[],
  center: number,
  band: number,
): ChallengeRating[] {
  const gap = (c: ChallengeRating) => Math.abs(c.rating - center);
  const inBand = challenges.filter((c) => gap(c) <= band);

  if (inBand.length > 0 || challenges.length === 0) {
    return inBand;
  }

  const nearest = Math.min(...challenges.map(gap));

  return challenges.filter((c) => gap(c) === nearest);
}

/** The challenges a format could ask now: its kinds, of items in its pool not dealt yet. */
function candidates(
  pools: ArenaPools,
  ratings: readonly ChallengeRating[],
  state: DealState,
  format: ArenaMinigameId,
): ChallengeRating[] {
  const kinds: readonly PromptKind[] = FORMAT_KINDS[format];
  const inPool = (id: string) =>
    format === "gap-guard"
      ? pools.gaps.has(id)
      : format === "sentence-building"
        ? pools.sentences.has(id)
        : pools.words.includes(id);

  return ratings.filter(
    (c) =>
      kinds.includes(c.promptKind) &&
      !state.used.has(c.itemId) &&
      inPool(c.itemId),
  );
}

/** A matching board led by `first`: two more words near the target that share no answer with it or each other. */
function board(
  pools: ArenaPools,
  first: ChallengeRating,
  pool: readonly ChallengeRating[],
  target: Target,
  random: () => number,
): ChallengeRating[] | null {
  const chosen = [first];

  while (chosen.length < ARENA.boardPairs) {
    const free = pool.filter(
      (c) =>
        !chosen.some(
          (o) => o.itemId === c.itemId || pools.clashes(o.itemId, c.itemId),
        ),
    );
    const next = pick(near(free, target.center, target.band), random);

    if (!next) {
      return null;
    }

    chosen.push(next);
  }

  return chosen;
}

/** The prompt that asks `challenge` in `format`. */
function promptOf(
  pools: ArenaPools,
  format: ArenaMinigameId,
  itemId: string,
  random: () => number,
): string | undefined {
  switch (format) {
    case "gap-guard":
      return pick(pools.gaps.get(itemId) ?? [], random);
    case "sentence-building":
      return pick(pools.sentences.get(itemId) ?? [], random);
    case "word-strike":
    case "multiple-choice":
    case "listening":
    case "matching-pairs":
      return itemId;

    default: {
      const unhandled: never = format;

      throw new Error(`Unknown Arena format ${String(unhandled)}`);
    }
  }
}

/**
 * The player's next challenge, or null when their pack has nothing left to
 * deal this match. `random` is consumed in a fixed order: the due check,
 * the format, then the challenge. A due deal takes the most at-risk due card
 * any fresh format can ask.
 */
export function dealChallenge(
  pools: ArenaPools,
  ratings: readonly ChallengeRating[],
  state: DealState,
  random: () => number = Math.random,
): DealtChallenge | null {
  const wantsDue = random() < 1 / ARENA.missedEvery && !state.spike;
  const place = new Map(state.due.map((key, i) => [key, i]));
  const rankOf = (c: ChallengeRating) => place.get(keyOf(c)) ?? Infinity;
  const formats = ARENA_MINIGAME_IDS.filter(
    (f) => f !== "listening" || state.listens,
  ).map((format) => {
    const all = candidates(pools, ratings, state, format);
    const due = all
      .filter(
        (c) =>
          place.has(keyOf(c)) &&
          Math.abs(c.rating - state.player) <= ARENA.missedBand,
      )
      .sort((a, b) => rankOf(a) - rankOf(b));

    return { format, all, due };
  });
  const dealable = formats.filter(
    (f) =>
      f.all.length >= (f.format === "matching-pairs" ? ARENA.boardPairs : 1),
  );
  const fresh = dealable.filter((f) => f.format !== state.previous);
  const choices = fresh.length > 0 ? fresh : dealable;
  const withDue = choices.filter((f) => f.due.length > 0);
  const fromDue = wantsDue && withDue.length > 0;
  const firstDue = (f: { due: ChallengeRating[] }) =>
    Math.min(...f.due.map(rankOf));
  let left = fromDue
    ? withDue.toSorted((a, b) => firstDue(a) - firstDue(b))
    : choices;

  // A format can still fail (a board whose last words share an answer): try the others.
  while (left.length > 0) {
    const chosen = fromDue ? left.at(0) : pick(left, random);

    if (!chosen) {
      break;
    }

    const dealt = dealIn(pools, chosen, fromDue, targetOf(state), random);

    if (dealt) {
      return dealt;
    }

    left = left.filter((f) => f !== chosen);
  }

  return null;
}

/** A challenge in the chosen format, or null if it can't make one. */
function dealIn(
  pools: ArenaPools,
  chosen: {
    format: ArenaMinigameId;
    all: ChallengeRating[];
    due: ChallengeRating[];
  },
  fromDue: boolean,
  target: Target,
  random: () => number,
): DealtChallenge | null {
  const first = fromDue
    ? chosen.due.at(0)
    : pick(near(chosen.all, target.center, target.band), random);

  if (!first) {
    return null;
  }

  const asked =
    chosen.format === "matching-pairs"
      ? board(pools, first, chosen.all, target, random)
      : [first];
  const promptId = promptOf(pools, chosen.format, first.itemId, random);

  if (!asked || promptId == null) {
    return null;
  }

  const itemIds = asked.map((c) => c.itemId);

  return {
    minigame: chosen.format,
    promptKind: first.promptKind,
    promptId: chosen.format === "matching-pairs" ? itemIds.join(",") : promptId,
    itemIds,
    rating: Math.round(
      asked.reduce((sum, c) => sum + c.rating, 0) / asked.length,
    ),
  };
}
