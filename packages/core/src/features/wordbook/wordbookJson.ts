import type { PromptKind } from "../../game/types.ts";
import type {
  Wordbook,
  WordbookDetail,
  WordbookEntry,
  WordbookKind,
} from "./wordbook.ts";
import { MISSED_KINDS } from "./wordbookFilter.ts";

/*
 * The mobile app reads the Wordbook routes' JSON with these guards rather
 * than zod, as the web reads its stats route: what came over the wire is
 * checked, and its days (strings in JSON) are dates again.
 */

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null;

const isCount = (v: unknown): v is number => typeof v === "number";

const isPromptKind = (v: unknown): v is PromptKind =>
  MISSED_KINDS.some((k) => k === v);

/** A day sent as an ISO string, as a date; null for anything else. */
function dayOf(v: unknown): Date | null {
  const day = typeof v === "string" ? new Date(v) : null;

  return day && !Number.isNaN(day.getTime()) ? day : null;
}

function kindFromJson(v: unknown): WordbookKind | null {
  if (
    !isRecord(v) ||
    !isPromptKind(v.kind) ||
    !isCount(v.right) ||
    !isCount(v.wrong) ||
    !isCount(v.timeouts) ||
    !isCount(v.run)
  ) {
    return null;
  }

  return {
    kind: v.kind,
    right: v.right,
    wrong: v.wrong,
    timeouts: v.timeouts,
    run: v.run,
  };
}

function entryFromJson(v: unknown): WordbookEntry | null {
  if (!isRecord(v) || !Array.isArray(v.kinds)) {
    return null;
  }

  const kinds = v.kinds.map(kindFromJson);
  const firstSeenAt = dayOf(v.firstSeenAt);
  const lastMissedAt = dayOf(v.lastMissedAt);

  if (
    typeof v.itemId !== "string" ||
    !isCount(v.right) ||
    !isCount(v.misses) ||
    !isCount(v.timeouts) ||
    !(v.averageMs === null || isCount(v.averageMs)) ||
    !firstSeenAt ||
    (v.lastMissedAt !== null && !lastMissedAt) ||
    kinds.some((k) => k === null)
  ) {
    return null;
  }

  return {
    itemId: v.itemId,
    kinds: kinds.filter((k) => k !== null),
    right: v.right,
    misses: v.misses,
    timeouts: v.timeouts,
    firstSeenAt,
    lastMissedAt,
    averageMs: v.averageMs,
  };
}

/** The Wordbook list route's answer, a tab's entries; null when it doesn't read. */
export function entriesFromJson(v: unknown): WordbookEntry[] | null {
  if (!Array.isArray(v)) {
    return null;
  }

  const entries = v.map(entryFromJson);

  return entries.some((e) => e === null)
    ? null
    : entries.filter((e) => e !== null);
}

/** The Wordbook page route's answer, a page with the counts; null when it doesn't read. */
export function wordbookFromJson(v: unknown): Wordbook | null {
  if (
    !isRecord(v) ||
    !isCount(v.seen) ||
    !isCount(v.missedCount) ||
    !isCount(v.bestCount) ||
    !isCount(v.page) ||
    !isCount(v.pageCount)
  ) {
    return null;
  }

  const entries = entriesFromJson(v.entries);
  const list = v.list === null ? null : entriesFromJson(v.list);

  if (!entries || (v.list !== null && !list)) {
    return null;
  }

  return {
    seen: v.seen,
    missedCount: v.missedCount,
    bestCount: v.bestCount,
    page: v.page,
    pageCount: v.pageCount,
    entries,
    list,
  };
}

/**
 * The entries of the pages loaded so far, in order, each item once: an item
 * that moved onto the next page between two reads (a game played meanwhile)
 * shows where it was first read.
 */
export function joinPages(pages: readonly Wordbook[]): WordbookEntry[] {
  const seen = new Set<string>();

  return pages
    .flatMap((p) => p.entries)
    .filter((e) => {
      if (seen.has(e.itemId)) {
        return false;
      }

      seen.add(e.itemId);

      return true;
    });
}

/**
 * Whether the word stats route's JSON is an opened row's stats. A wrong
 * prompt kind only picks the language a wrong answer is shown in, so its
 * value isn't checked.
 */
export function isWordStats(v: unknown): v is WordbookDetail {
  return (
    isRecord(v) &&
    isCount(v.rightInARow) &&
    (v.averageMs === null || isCount(v.averageMs)) &&
    Array.isArray(v.wrongAnswers) &&
    v.wrongAnswers.every(
      (a) =>
        isRecord(a) &&
        typeof a.given === "string" &&
        typeof a.kind === "string" &&
        isCount(a.count),
    )
  );
}
