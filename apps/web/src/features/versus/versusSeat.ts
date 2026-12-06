/**
 * The secret that holds this tab's seat in a versus room, kept for the tab
 * only (sessionStorage), so a reload keeps the seat and two windows can be
 * two players. Storage can be missing or blocked: then the seat lasts until
 * the page closes.
 */
const KEY = (code: string) => `word-duel:versus:${code}`;
const STRANGER_KEY = (code: string) => `${KEY(code)}:stranger`;
const held = new Map<string, string>();
const strangers = new Set<string>();

export function readSeat(code: string): string | null {
  const kept = held.get(code);

  if (kept !== undefined) {
    return kept;
  }

  try {
    return window.sessionStorage.getItem(KEY(code));
  } catch {
    return null;
  }
}

/**
 * Keeps this tab's seat. `stranger`: FIND OPPONENT found the seat, so the
 * room's code is never shown (nobody else is to be invited into it).
 */
export function keepSeat(code: string, token: string, stranger = false) {
  held.set(code, token);

  if (stranger) {
    strangers.add(code);
  }

  try {
    window.sessionStorage.setItem(KEY(code), token);

    if (stranger) {
      window.sessionStorage.setItem(STRANGER_KEY(code), "1");
    }
  } catch {
    // Blocked storage: the seat is kept in memory for this page load.
  }
}

/** Whether this tab's seat in the room came from FIND OPPONENT (`keepSeat`). */
export function isStrangerSeat(code: string): boolean {
  if (strangers.has(code)) {
    return true;
  }

  try {
    return window.sessionStorage.getItem(STRANGER_KEY(code)) != null;
  } catch {
    return false;
  }
}
