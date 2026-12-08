/**
 * Which of the duel's sounds a Wordbies run plays (ADR 0016): a change in
 * what the run shows becomes the sounds for it. Pure, so it can be tested in
 * Node.
 */
import type { SoundName } from "../sound/soundBank.ts";
import type { WordbiesState } from "./wordbies.ts";

/**
 * The sounds to play now that the run shows `next` instead of `prev`: the
 * countdown, the right answer on a knockout, the heart break when a Wordbie
 * reaches Stik, stage clear as a wave's band shows, and win (a new best) or
 * lose at game over. A first view (`prev` null) plays nothing.
 */
export function wordbiesSounds(
  prev: WordbiesState | null,
  next: WordbiesState,
): SoundName[] {
  if (!prev) {
    return [];
  }

  const sounds: SoundName[] = [];

  if (
    next.phase === "countdown" &&
    (prev.phase !== "countdown" || prev.count !== next.count)
  ) {
    sounds.push(next.count > 0 ? "count" : "go");
  }

  // Play again starts every count from 0, so only a rise is an event.
  if (next.score > prev.score) {
    sounds.push("right");
  }

  if (next.hurtKey > prev.hurtKey) {
    sounds.push("heartBreak");
  }

  if (next.wave > prev.wave) {
    sounds.push("stageClear");
  }

  if (next.phase === "gameOver" && prev.phase !== "gameOver") {
    sounds.push(next.newBest ? "win" : "lose");
  }

  return sounds;
}
