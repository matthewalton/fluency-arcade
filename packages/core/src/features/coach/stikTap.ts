/**
 * The reaction a tap on Stik plays, in both apps (#626, #632). Plain, so
 * each app draws it its own way.
 */

/** The reactions a tap on Stik picks from: every pose drawn, bar idle and wait. */
const TAP_POSES = ["wave", "cheer", "right", "shrug", "dizzy", "miss"] as const;

/** One of Stik's poses a tap can play. */
export type TapPose = (typeof TAP_POSES)[number];

/**
 * The reaction a tap on Stik plays: a random one of his poses, never the one
 * the last tap played (`last`).
 */
export function tapReaction(
  last: TapPose | null,
  random: () => number = Math.random,
): TapPose {
  const poses = TAP_POSES.filter((pose) => pose !== last);

  return poses[Math.floor(random() * poses.length)];
}
