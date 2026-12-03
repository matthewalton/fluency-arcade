import { queryOptions } from "@tanstack/react-query";

import type { WordbookDetail } from "@/server/data/wordbookDetail";

import { WORDBOOK } from "../config/game.ts";

/** The first part of every word stats query key; a recorded duel invalidates them all. */
export const WORD_STATS_KEY = "word-stats";

/** The word stats route for one item of a pack. */
export const wordStatsUrl = (packId: string, itemId: string) =>
  `/api/packs/${encodeURIComponent(packId)}/words/${encodeURIComponent(itemId)}/stats`;

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null;

/**
 * Whether the route's JSON is an opened row's stats. A guard rather than zod,
 * which stays out of the browser; a wrong prompt kind only picks the target
 * language for a wrong answer, so its value isn't checked.
 */
export function isWordStats(v: unknown): v is WordbookDetail {
  return (
    isRecord(v) &&
    typeof v.rightInARow === "number" &&
    (v.averageMs === null || typeof v.averageMs === "number") &&
    Array.isArray(v.wrongAnswers) &&
    v.wrongAnswers.every(
      (a) =>
        isRecord(a) &&
        typeof a.given === "string" &&
        typeof a.kind === "string" &&
        typeof a.count === "number",
    )
  );
}

async function fetchWordStats(
  packId: string,
  itemId: string,
  signal: AbortSignal,
): Promise<WordbookDetail> {
  const res = await fetch(wordStatsUrl(packId, itemId), { signal });
  const body: unknown = res.ok ? await res.json() : null;

  if (!isWordStats(body)) {
    throw new Error(`Word stats ${String(res.status)} for ${itemId}`);
  }

  return body;
}

/**
 * One item's stats for the signed-in account, kept in the browser for a few
 * minutes: reopening a row, or coming back to the Wordbook, shows them with
 * no request. Hovering or focusing a row prefetches them.
 */
export const wordStatsQuery = (packId: string, itemId: string) =>
  queryOptions({
    queryKey: [WORD_STATS_KEY, packId, itemId],
    queryFn: ({ signal }) => fetchWordStats(packId, itemId, signal),
    staleTime: WORDBOOK.statsFreshMs,
    // One retry for a dropped connection; a guest or unknown item won't change.
    retry: 1,
  });
