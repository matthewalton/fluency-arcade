/**
 * The small pixel icons both apps draw: one string per row, `1` for a filled
 * pixel. Each app turns the rows into its own shapes (SVG on the web, views in
 * the mobile app).
 */

/** The 7 × 6 heart of the heart rows. */
export const HEART_ROWS = [
  "0110110",
  "1111111",
  "1111111",
  "0111110",
  "0011100",
  "0001000",
] as const;

/** The review list's 7 × 7 tick, beside the accepted answer. */
export const TICK_ROWS = [
  "0000000",
  "0000001",
  "0000010",
  "1000100",
  "0101000",
  "0010000",
  "0000000",
] as const;

/** The review list's 7 × 7 cross, beside the answer the player gave. */
export const CROSS_ROWS = [
  "1100011",
  "0110110",
  "0011100",
  "0001000",
  "0011100",
  "0110110",
  "1100011",
] as const;

/** The review list's 7 × 7 clock, beside TOO SLOW. */
export const CLOCK_ROWS = [
  "0011100",
  "0100010",
  "1001001",
  "1001001",
  "1001101",
  "0100010",
  "0011100",
] as const;
