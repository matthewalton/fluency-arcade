/**
 * A gate that lets `max` reports of each kind through per window of
 * `windowMs` and drops the rest, so one stuck spell can't spend the month's
 * free Sentry quota (ADR 0020). Hand-written: Sentry's SDK has no per-kind
 * limit, and `eventCap` counts a whole page load, not a window. A server
 * instance keeps its own counts.
 */
export function rateLimit(
  max: number,
  windowMs: number,
): (kind: string, nowMs: number) => boolean {
  const windows = new Map<string, { from: number; sent: number }>();

  return (kind, nowMs) => {
    const current = windows.get(kind);

    if (!current || nowMs - current.from >= windowMs) {
      windows.set(kind, { from: nowMs, sent: 1 });

      return max > 0;
    }

    current.sent += 1;

    return current.sent <= max;
  };
}
