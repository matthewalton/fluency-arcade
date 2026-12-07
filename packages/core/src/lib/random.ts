/**
 * A Fisher–Yates shuffle; `random` is `Math.random` unless a seeded generator
 * is given. Hand-written: the platform has no shuffle, and sorting with a random
 * comparator isn't uniform.
 */
export function shuffle<T>(
  items: readonly T[],
  random: () => number = Math.random,
): T[] {
  const out = items.slice();

  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));

    [out[i], out[j]] = [out[j], out[i]];
  }

  return out;
}

/** How often due items are dealt while any are left in a pass: one round in this many. */
export const MISSED_EVERY = 3;

/**
 * An item's place among the due ones (#598): lower is dealt sooner, items of
 * one rank in any order. Undefined when the item isn't due.
 */
export type DueRank<T> = (item: T) => number | undefined;

const isDueIn =
  <T>(rank: DueRank<T>) =>
  (item: T) =>
    rank(item) !== undefined;

/**
 * Shuffles items with the due ones worked in early (ADR 0010, #598): each
 * block of `MISSED_EVERY` rounds deals one due item, lowest rank first, at a
 * random place in the block, until every due item is dealt; the rest follow
 * in a plain shuffle. With nothing due this is a plain shuffle.
 */
export function weave<T>(items: readonly T[], rank: DueRank<T>): T[] {
  const isDue = isDueIn(rank);
  const due = shuffle(items.filter(isDue)).sort(
    (a, b) => (rank(a) ?? 0) - (rank(b) ?? 0),
  );
  const rest = shuffle(items.filter((item) => !isDue(item)));
  const out: T[] = [];

  while (due.length > 0 && rest.length > 0) {
    const block = rest.splice(0, MISSED_EVERY - 1);

    block.splice(
      Math.floor(Math.random() * (block.length + 1)),
      0,
      due.shift() as T,
    );
    out.push(...block);
  }

  return [...out, ...due, ...rest];
}

export interface Draw<T> {
  /** Deals the next item. */
  next: () => T;
  /**
   * Works due items in early from now on: the rest of this pass is re-dealt
   * with them woven in, and so is every later pass. Items already dealt this
   * pass don't come back.
   */
  workIn: (rank: DueRank<T>) => void;
  /** Returns dealt items that went unused, so they are the next ones dealt, even if items are worked in first. */
  putBack: (items: readonly T[]) => void;
}

const noneDue = () => undefined;

/**
 * Deals a pool in a shuffled draw order: nothing comes back until the whole
 * pool has been dealt, then the pool is reshuffled, never starting with the
 * one just dealt. Due items, once known, are worked in early in each pass
 * (`weave`).
 */
export function drawOrder<T>(
  pool: readonly T[],
  rank: DueRank<T> = noneDue,
): Draw<T> {
  if (pool.length === 0) {
    throw new Error("drawOrder needs a non-empty pool");
  }

  let dueRank = rank;
  let order: T[] = [];
  // Put back and not yet dealt again: held apart from the order, so a re-weave leaves them in front.
  let back: T[] = [];
  let last: T | undefined;

  return {
    next: () => {
      if (back.length === 0 && order.length === 0) {
        order = weave(pool, dueRank);

        // No back-to-back repeat across a reshuffle. Swap with one of the
        // same kind (due or not) where possible, to keep the weave.
        if (order.length > 1 && order[0] === last) {
          const isDue = isDueIn(dueRank);
          const others = order.map((_, i) => i).slice(1);
          const alike = others.filter(
            (i) => isDue(order[i]) === isDue(order[0]),
          );
          const from = alike.length > 0 ? alike : others;
          const swap = from[Math.floor(Math.random() * from.length)];

          [order[0], order[swap]] = [order[swap], order[0]];
        }
      }

      const dealt = (back.length > 0 ? back : order).shift();

      // The pool is never empty, so a fresh pass always has an item to deal.
      if (dealt === undefined) {
        throw new Error("drawOrder ran out of items to deal");
      }

      last = dealt;

      return dealt;
    },
    workIn: (rankNow) => {
      dueRank = rankNow;
      order = weave(order, dueRank);
    },
    putBack: (items) => {
      // A reshuffle since they were dealt may have queued them again: one copy each.
      back = [...new Set([...items, ...back])];
      order = order.filter((item) => !back.includes(item));
    },
  };
}

/**
 * The due rank of items that each hold one or more item ids (a Word Strike
 * card holds several): the place of its earliest id in `dueIds`, which are
 * in due order. Undefined when none of its ids is due.
 */
export function dueRankOf<T>(
  dueIds: readonly string[],
  idsOf: (item: T) => readonly string[],
): DueRank<T> {
  const place = new Map(dueIds.map((id, i) => [id, i]));

  return (item) => {
    const places = idsOf(item).flatMap((id) => place.get(id) ?? []);

    return places.length > 0 ? Math.min(...places) : undefined;
  };
}

/**
 * A seeded generator (mulberry32) over a text seed hashed with FNV-1a; the same
 * seed always gives the same numbers. Hand-written: neither `Math.random` nor
 * `crypto` can be seeded, and these few lines give the server and both
 * browsers the same order without a dependency.
 */
export function seededRandom(seed: string): () => number {
  let h = 0x811c9dc5;

  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 0x01000193);
  }

  let a = h >>> 0;

  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);

    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** `shuffle` with a seed: every caller with the same seed and items gets the same order. */
export const seededShuffle = <T>(items: readonly T[], seed: string): T[] =>
  shuffle(items, seededRandom(seed));

/** The items sorted by their rank keys, items with the same key kept in their order: a versus round's server-fixed order, the same for both players. */
export const rankOrder = <T>(
  items: readonly T[],
  rank: (item: T) => string,
): T[] =>
  items
    .map((item) => ({ item, key: rank(item) }))
    .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
    .map((k) => k.item);
