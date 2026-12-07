import type { GamePick } from "@fluency-arcade/core/features/versus/gameCards";

/**
 * Each Versus game card's pixel icon, the web's (`GameIcon.tsx`, round 37,
 * VsPickD) as rows: the main shape, and a second drawn over it in the accent
 * colour (or, with `hole`, in the card's colour, cut out of the first).
 */
export const GAME_ICONS: Record<
  GamePick,
  { main: readonly string[]; second: readonly string[]; hole?: true }
> = {
  "word-strike": {
    main: [
      "00111",
      "01110",
      "11100",
      "11111",
      "00111",
      "01110",
      "01100",
      "11000",
    ],
    second: [],
  },
  "gap-guard": {
    main: [
      "1111111",
      "1111111",
      "1111111",
      "1111111",
      "0111110",
      "0011100",
      "0001000",
      "0000000",
    ],
    second: ["0000000", "0001000", "0001000", "0001000"],
    hole: true,
  },
  "multiple-choice": {
    main: [
      "1110000",
      "1110000",
      "1110000",
      "0000000",
      "1110111",
      "1110111",
      "1110111",
    ],
    second: ["0000111", "0000111", "0000111"],
  },
  "sentence-building": {
    main: ["1111011", "1111011", "0000000", "1101111", "1101111"],
    second: [
      "0000000",
      "0000000",
      "0000000",
      "0000000",
      "0000000",
      "0000000",
      "1111111",
    ],
  },
  "matching-pairs": {
    main: [
      "11100000",
      "11100000",
      "11100000",
      "00000000",
      "11100111",
      "11100111",
      "11100111",
    ],
    second: ["00000111", "00011111", "00000111"],
  },
  // Lines of text, the caret after the one being typed.
  "typing-race": {
    main: [
      "11111111",
      "00000000",
      "00000000",
      "11110000",
      "00000000",
      "00000000",
      "11111111",
    ],
    second: ["00000000", "00000000", "00000100", "00000100", "00000100"],
  },
  listening: {
    main: [
      "00010000",
      "00110000",
      "11110000",
      "11110000",
      "11110000",
      "00110000",
      "00010000",
    ],
    second: [
      "00000010",
      "00000001",
      "00000101",
      "00000101",
      "00000101",
      "00000001",
      "00000010",
    ],
  },
  random: {
    main: [
      "1111111",
      "1111111",
      "1111111",
      "1111111",
      "1111111",
      "1111111",
      "1111111",
    ],
    second: ["0000000", "0100010", "0000000", "0001000", "0000000", "0100010"],
    hole: true,
  },
};
