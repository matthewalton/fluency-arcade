/**
 * The room screen's leaving effect: nothing while the screen is open, then
 * `leave` in its cleanup, so every way out (BACK, MENU, the swipe back,
 * Android's back button, the app dropping the screen) leaves the room and
 * frees the rival.
 */
export function leaveOnExit(leave: () => void): () => void {
  return () => leave();
}
