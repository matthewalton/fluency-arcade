import { DIRECTIONS } from "../../config/game.ts";
import type { Direction, PromptKind, Reason } from "../../game/types.ts";
import { byLabel, type ItemLabel } from "./itemLabel.ts";
import type { ProgressWeek } from "./progressWeeks.ts";
import { FOCUS_KINDS, type FocusKind, type WeakSpot } from "./weakSpot.ts";
import type { Where, WhereLine } from "./whereLines.ts";
import type {
  AppWordbook,
  GroupedEntry,
  WordbookBoards,
  WordbookDetail,
  WordbookEntry,
  WordbookGroups,
  WordbookKind,
  WrongAnswer,
} from "./wordbook.ts";
import { MISSED_KINDS } from "./wordbookFilter.ts";
import type { HistorySquare, ItemHistory, SpeedTrend } from "./wordHistory.ts";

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

/** A row's label, its days back as dates; null when it doesn't read. */
function labelFromJson(v: unknown): ItemLabel | null {
  if (!isRecord(v)) {
    return null;
  }

  switch (v.label) {
    case "due": {
      const missedAt = dayOf(v.missedAt);

      return isCount(v.recall) && (v.missedAt === null || missedAt)
        ? { label: "due", recall: v.recall, missedAt }
        : null;
    }

    case "learning": {
      const due = dayOf(v.due);

      return due ? { label: "learning", due } : null;
    }

    case "new":
      return isCount(v.answers) ? { label: "new", answers: v.answers } : null;
    case "solid":
      return isCount(v.stability)
        ? { label: "solid", stability: v.stability }
        : null;
    default:
      return null;
  }
}

function groupedFromJson(v: unknown): GroupedEntry | null {
  const entry = entryFromJson(v);

  if (!entry || !isRecord(v)) {
    return null;
  }

  const label = labelFromJson(v.label);
  const lastAt = dayOf(v.lastAt);
  const nextDue = dayOf(v.nextDue);

  return label && lastAt && nextDue
    ? { ...entry, label, lastAt, nextDue }
    : null;
}

/** Every item of `v` read by `read`; null when `v` isn't a list or one doesn't read. */
function listFromJson<T>(v: unknown, read: (item: unknown) => T | null) {
  if (!Array.isArray(v)) {
    return null;
  }

  const items = v.map(read);

  return items.some((i) => i === null) ? null : items.filter((i) => i !== null);
}

const countOf = (v: unknown) => (isCount(v) ? v : null);

function groupsFromJson(v: unknown): WordbookGroups | null {
  if (
    !isRecord(v) ||
    !isRecord(v.counts) ||
    !isRecord(v.groups) ||
    !isCount(v.tomorrow) ||
    typeof v.whole !== "boolean"
  ) {
    return null;
  }

  const { counts: c, groups: g } = v;
  const counts = byLabel((label) => countOf(c[label]));
  const groups = byLabel((label) => listFromJson(g[label], groupedFromJson));
  const at = dayOf(v.at);

  if (
    !at ||
    counts.due === null ||
    counts.learning === null ||
    counts.new === null ||
    counts.solid === null ||
    !groups.due ||
    !groups.learning ||
    !groups.new ||
    !groups.solid
  ) {
    return null;
  }

  return {
    counts: {
      due: counts.due,
      learning: counts.learning,
      new: counts.new,
      solid: counts.solid,
    },
    tomorrow: v.tomorrow,
    groups: {
      due: groups.due,
      learning: groups.learning,
      new: groups.new,
      solid: groups.solid,
    },
    whole: v.whole,
    at,
  };
}

const isFocusKind = (v: unknown): v is FocusKind =>
  FOCUS_KINDS.some((k) => k === v);

const isWeek = (v: unknown): v is ProgressWeek =>
  isRecord(v) && isCount(v.solid) && (v.right === null || isCount(v.right));

const isWeak = (v: unknown): v is WeakSpot =>
  isRecord(v) && isFocusKind(v.kind) && isCount(v.right) && isCount(v.rest);

const isFocusItem = (v: unknown) =>
  isRecord(v) &&
  typeof v.itemId === "string" &&
  (v.label === "due" || v.label === "learning");

const isFocus = (v: unknown): v is NonNullable<WordbookBoards["focus"]> =>
  isRecord(v) &&
  isFocusKind(v.kind) &&
  Array.isArray(v.items) &&
  v.items.every(isFocusItem);

const isBoards = (v: unknown): v is WordbookBoards =>
  isRecord(v) &&
  Array.isArray(v.weeks) &&
  v.weeks.every(isWeek) &&
  (v.weak === null || isWeak(v.weak)) &&
  (v.focus === null || isFocus(v.focus));

/** The mobile app's Wordbook route's answer, the groups' days back as dates; null when it doesn't read. */
export function appWordbookFromJson(v: unknown): AppWordbook | null {
  if (!isRecord(v) || !isBoards(v.boards)) {
    return null;
  }

  const book = groupsFromJson(v.book);

  return book && { book, boards: v.boards };
}

const REASONS = [
  "correct",
  "wrong",
  "timeout",
] as const satisfies readonly Reason[];

const isReason = (v: unknown): v is Reason => REASONS.some((r) => r === v);

const isDirection = (v: unknown): v is Direction | null =>
  v === null || DIRECTIONS.some((d) => d === v);

const isWrongAnswer = (a: unknown): a is WrongAnswer =>
  isRecord(a) &&
  typeof a.given === "string" &&
  isPromptKind(a.kind) &&
  isCount(a.count);

function squareFromJson(v: unknown): HistorySquare | null {
  const at = isRecord(v) ? dayOf(v.at) : null;

  if (
    !isRecord(v) ||
    !at ||
    typeof v.minigame !== "string" ||
    !isDirection(v.direction) ||
    !isReason(v.outcome)
  ) {
    return null;
  }

  return {
    at,
    minigame: v.minigame,
    direction: v.direction,
    outcome: v.outcome,
  };
}

const isSpeed = (v: unknown): v is SpeedTrend =>
  isRecord(v) &&
  (v.trend === "faster" || v.trend === "slower" || v.trend === "steady") &&
  isCount(v.beforeMs) &&
  isCount(v.nowMs);

function historyFromJson(v: unknown): ItemHistory | null {
  if (
    !isRecord(v) ||
    !Array.isArray(v.strip) ||
    !(v.speed === null || isSpeed(v.speed))
  ) {
    return null;
  }

  const strip = v.strip.map(squareFromJson);

  return strip.some((s) => s === null)
    ? null
    : { strip: strip.filter((s) => s !== null), speed: v.speed };
}

const isWhereLine = (v: unknown): v is WhereLine =>
  isRecord(v) &&
  typeof v.minigame === "string" &&
  isDirection(v.direction) &&
  isCount(v.right) &&
  isCount(v.total);

const isWhere = (v: unknown): v is Where =>
  isRecord(v) &&
  Array.isArray(v.lines) &&
  v.lines.every(isWhereLine) &&
  (v.weak === null || isWhereLine(v.weak));

/** The word stats route's answer, an opened row's stats, its strip's days back as dates; null when it doesn't read. */
export function wordStatsFromJson(v: unknown): WordbookDetail | null {
  if (
    !isRecord(v) ||
    !isRecord(v.history) ||
    !isCount(v.rightInARow) ||
    !(v.averageMs === null || isCount(v.averageMs)) ||
    !Array.isArray(v.wrongAnswers) ||
    !v.wrongAnswers.every(isWrongAnswer) ||
    !isWhere(v.where)
  ) {
    return null;
  }

  const h = v.history;
  const history = {
    all: historyFromJson(h.all),
    "word-strike": historyFromJson(h["word-strike"]),
    gap: historyFromJson(h.gap),
    match: historyFromJson(h.match),
    typing: historyFromJson(h.typing),
  };
  const { all, gap, match, typing } = history;
  const wordStrike = history["word-strike"];

  if (!all || !wordStrike || !gap || !match || !typing) {
    return null;
  }

  return {
    rightInARow: v.rightInARow,
    averageMs: v.averageMs,
    wrongAnswers: v.wrongAnswers,
    history: { all, "word-strike": wordStrike, gap, match, typing },
    where: v.where,
  };
}
