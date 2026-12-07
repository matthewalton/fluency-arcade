/** What game over's tip needs about the items one game missed. */
export interface GameOverReads {
  /**
   * How often the account has missed each item in this pack (wrong answers
   * and timeouts, every prompt kind); an item never played is left out.
   * Null for a guest (ADR 0008).
   */
  totals: Partial<Record<string, number>> | null;
  /** Each item's word note, for guests and accounts alike: notes are pack content. */
  notes: Partial<Record<string, string>>;
}

/** Whether a value is a plain object whose every value is of one type. */
const isRecordOf = (value: unknown, type: "number" | "string") =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value) &&
  Object.values(value).every((v) => typeof v === type);

/** Whether a server's answer is the game over reads: the mobile app checks what its route sent. */
export function isGameOverReads(value: unknown): value is GameOverReads {
  if (value === null || typeof value !== "object") {
    return false;
  }

  if (!("totals" in value) || !("notes" in value)) {
    return false;
  }

  return (
    (value.totals === null || isRecordOf(value.totals, "number")) &&
    isRecordOf(value.notes, "string")
  );
}
