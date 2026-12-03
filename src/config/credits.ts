/**
 * Credits the packs and `package.json` can't give: every font the app or a
 * pack loads, and the licence we use of a dual-licensed library. A test
 * (`src/lib/credits.test.mts`) fails when a pack loads a font missing here.
 */

export interface FontCredit {
  /** The CSS font-family name, as a pack's `fonts.words.family` gives it. */
  family: string;
  licence: string;
  /** Where the font comes from. */
  url: string;
}

const OFL = "SIL Open Font License 1.1";

/** The app font first, then every pack font, then the fill font (`src/fonts/fill.ts`). */
export const FONT_CREDITS: readonly FontCredit[] = [
  {
    family: "Pixelify Sans",
    licence: OFL,
    url: "https://fonts.google.com/specimen/Pixelify+Sans",
  },
  { family: "Jua", licence: OFL, url: "https://fonts.google.com/specimen/Jua" },
  {
    family: "Nunito",
    licence: OFL,
    url: "https://fonts.google.com/specimen/Nunito",
  },
];

/** The licence we use, by package name, where a library offers a choice. */
export const CHOSEN_LICENCES: Readonly<Record<string, string>> = {
  jszip: "MIT",
};
