/**
 * The line beside REMATCH at versus game over, if any, by message key: whose
 * press it waits for, else what PLAYER 1 changed (which cancelled PLAYER 2's
 * press; pass `changed` only for PLAYER 2).
 */
export function rematchLine({
  asked,
  rivalAsked,
  changed,
}: {
  asked: boolean;
  rivalAsked: boolean;
  changed: "game" | "settings" | null;
}) {
  if (asked) {
    return "versus.waitingForRival";
  }

  if (rivalAsked) {
    return "versus.rivalWantsRematch";
  }

  if (!changed) {
    return null;
  }

  return changed === "game" ? "versus.changedGame" : "versus.changedSettings";
}
