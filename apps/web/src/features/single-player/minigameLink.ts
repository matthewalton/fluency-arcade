/**
 * The minigame a hub tip opens (TRY IT, or PLAY for the weaker direction),
 * handed to the Single player area in memory during a client-side
 * navigation, so its card is the active one. Lost on a reload, which shows
 * the first card.
 */
let shown: string | null = null;

/** Called as a hub tip's button navigates to the Single player area. */
export function showMinigame(minigameId: string) {
  shown = minigameId;
}

/** The minigame to show, once: later calls return null until the next showMinigame. */
export function takeShownMinigame(): string | null {
  const taken = shown;

  shown = null;

  return taken;
}
