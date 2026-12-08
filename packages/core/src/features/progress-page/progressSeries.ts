/**
 * The Progress page's charts (#596): SOLID ITEMS, RIGHT ANSWERS and SPEED
 * over one window, worked out on read from the round log by reading the
 * Wordbook's labels (#590) at each point from one `labelTimeline`; nothing
 * is stored.
 */
import type { TimedAnswerRow } from "../../game/fsrs/dueCards.ts";
import type { Label } from "../wordbook/itemLabel.ts";

/** The window switch: 4 WEEKS by day, 3 MONTHS by week, ALL TIME by month. */
export const WINDOWS = ["4w", "3m", "all"] as const;
export type ProgressWindow = (typeof WINDOWS)[number];

/** One point of the charts: the day, week or month ending at `end`. */
type ProgressPoint = {
  end: Date;
  /** Items SOLID at `end`. */
  solid: number;
  /** Share of answers right, 0 to 1; null with no answers. */
  right: number | null;
  /** Average time of right answers, in ms; null with none. */
  speedMs: number | null;
  /** Share of answers too slow, 0 to 1; null with no answers. */
  tooSlow: number | null;
};

/** A stretch's figures, each null with no answers (speed: no right answers). */
type ProgressFigures = Omit<ProgressPoint, "end" | "solid">;

export type ProgressSeries = {
  /** The account's first round in the pack; null before it. */
  since: Date | null;
  /** Under `FIRST_WEEK_MS` since the first round: the charts wait. */
  firstWeek: boolean;
  /** Oldest first, the one ending now last; none before the first round. */
  points: ProgressPoint[];
  /** Items SOLID now. */
  solid: number;
  /** The change in SOLID items since the window began; null for ALL TIME. */
  solidChange: number | null;
  /** The whole window's figures. */
  window: ProgressFigures;
  /** The same figures for as long again before the window; null for ALL TIME. */
  before: ProgressFigures | null;
};

const DAY_MS = 86_400_000;
const FIRST_WEEK_MS = 7 * DAY_MS;

/** Points each rolling window draws at most, and how long each is. */
const ROLLING = {
  "4w": { points: 28, ms: DAY_MS },
  "3m": { points: 13, ms: 7 * DAY_MS },
} as const;

/** Where each point starts and ends, oldest first, from the one holding `first` to the one ending at `now`. */
function periods(window: ProgressWindow, first: number, now: Date) {
  const end = now.getTime();

  if (window === "all") {
    // Calendar months in UTC, the server's calendar; the last ends now.
    const from = new Date(first);
    const months =
      (now.getUTCFullYear() - from.getUTCFullYear()) * 12 +
      now.getUTCMonth() -
      from.getUTCMonth() +
      1;

    return Array.from({ length: months }, (_, i) => {
      const month = from.getUTCMonth() + i;

      return {
        start: Date.UTC(from.getUTCFullYear(), month, 1),
        end:
          i === months - 1
            ? end
            : Date.UTC(from.getUTCFullYear(), month + 1, 1),
      };
    });
  }

  const { points, ms } = ROLLING[window];

  return Array.from({ length: points }, (_, i) => ({
    start: end - (points - i) * ms,
    end: end - (points - 1 - i) * ms,
  })).filter((p) => p.end > first);
}

const average = (values: readonly number[]) =>
  values.length > 0
    ? values.reduce((sum, v) => sum + v, 0) / values.length
    : null;

/** Share right, speed and share too slow of `rows`. */
function figures(rows: readonly TimedAnswerRow[]): ProgressFigures {
  const right = rows.filter((r) => r.outcome === "correct");

  return {
    right: rows.length > 0 ? right.length / rows.length : null,
    speedMs: average(
      right.flatMap((r) => (r.answerMs === null ? [] : [r.answerMs])),
    ),
    tooSlow:
      rows.length > 0
        ? rows.filter((r) => r.outcome === "timeout").length / rows.length
        : null,
  };
}

const between = (rows: readonly TimedAnswerRow[], start: number, end: number) =>
  rows.filter((r) => r.at.getTime() > start && r.at.getTime() <= end);

/** Every item's label at a moment: `labelTimeline` over the same rows. */
type LabelsAt = (at: Date) => ReadonlyMap<string, Label>;

const solidAt = (labelsAt: LabelsAt, at: number) =>
  [...labelsAt(new Date(at)).values()].filter((l) => l === "solid").length;

/** A rolling window's figures, the ones before it and its change in SOLID items. */
function windowed(
  rows: readonly TimedAnswerRow[],
  labelsAt: LabelsAt,
  { points, ms }: { points: number; ms: number },
  end: number,
  solid: number,
) {
  const start = end - points * ms;

  return {
    solidChange: solid - solidAt(labelsAt, start),
    window: figures(between(rows, start, end)),
    before: figures(between(rows, start - points * ms, start)),
  };
}

/**
 * This week's figures as of `now` (#605's table): the change in SOLID items
 * over the last 7 days, and the share right in them and in the 7 before.
 * Each share is null with no answers; Typing race answers never count.
 */
export function weekChange(
  rows: readonly TimedAnswerRow[],
  labelsAt: LabelsAt,
  now: Date,
) {
  const end = now.getTime();
  const { solidChange, window, before } = windowed(
    rows.filter((r) => r.promptKind !== "typing"),
    labelsAt,
    { points: 7, ms: DAY_MS },
    end,
    solidAt(labelsAt, end),
  );

  return { solidChange, right: window.right, before: before.right };
}

/**
 * The charts for `window` as of `now`, from an account's rounds in one pack
 * and their labels at any moment (`labelTimeline(rows)`):
 * before its first round, the first week with nothing drawn. Typing race
 * answers never count.
 */
export function progressSeries(
  rows: readonly TimedAnswerRow[],
  labelsAt: LabelsAt,
  window: ProgressWindow,
  now: Date,
): ProgressSeries {
  const counted = rows
    .filter((r) => r.promptKind !== "typing" && r.at <= now)
    .toSorted((a, b) => a.at.getTime() - b.at.getTime());
  const first = counted.at(0)?.at.getTime();

  if (first === undefined) {
    return {
      since: null,
      firstWeek: true,
      points: [],
      solid: 0,
      solidChange: null,
      window: figures([]),
      before: null,
    };
  }

  const points = periods(window, first, now).map(({ start, end }) => ({
    end: new Date(end),
    solid: solidAt(labelsAt, end),
    ...figures(between(counted, start, end)),
  }));
  const solid = solidAt(labelsAt, now.getTime());
  const end = now.getTime();

  return {
    since: new Date(first),
    firstWeek: now.getTime() - first < FIRST_WEEK_MS,
    points,
    solid,
    ...(window === "all"
      ? { solidChange: null, window: figures(counted), before: null }
      : windowed(counted, labelsAt, ROLLING[window], end, solid)),
  };
}
