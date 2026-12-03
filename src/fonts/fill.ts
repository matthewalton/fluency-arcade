import localFont from "next/font/local";

/**
 * The fill font: Nunito ExtraBold, drawing the letters a pack's words font
 * lacks (accented Latin, ¿ ¡, typographic quotes and dashes) so none falls
 * back to a thin system font (ADR 0003). Every pack's words font is Jua, so
 * this is not pack data: it is self-hosted here (OFL, `Nunito-OFL.txt`),
 * subset to Google's latin and latin-ext ranges minus what Jua draws.
 *
 * Sized to sit with Jua: cap heights match and the x-height is within 5%.
 * Each override is Jua's metric (ascent 0.8, descent 0.2, line gap 0.25)
 * divided by the size adjust, so a line takes the same height whichever font
 * draws a letter and nothing moves when the font loads. The unicode range is
 * the file's own codepoints (`fill` in `coverage.json`, which
 * `pnpm check:packs` reads), so the fill never draws a letter Jua has, even
 * while Jua is still loading. Not preloaded: Korean pages never need it, and
 * as it takes Jua's line metrics a late swap moves nothing.
 */
export const fill = localFont({
  src: "./Nunito-ExtraBold-fill.woff2",
  variable: "--font-fill",
  adjustFontFallback: false,
  preload: false,
  declarations: [
    { prop: "size-adjust", value: "95.4%" },
    { prop: "ascent-override", value: "83.86%" },
    { prop: "descent-override", value: "20.96%" },
    { prop: "line-gap-override", value: "26.21%" },
    {
      prop: "unicode-range",
      value:
        "U+0060, U+00A1-0132, U+0134-017E, U+0181, U+018A, U+018F, U+0192, U+01A0-01A1, U+01AF-01B0, U+01B3-01B4, U+01C4-01CE, U+01D4, U+01E5-01E7, U+01E9-01EB, U+01EF, U+01FA-021B, U+021F, U+0226-0228, U+022A-022D, U+0230-0233, U+0237, U+0253, U+0257, U+0259, U+0292, U+02B9-02BC, U+02BE-02BF, U+02C6-02CC, U+02DA, U+02DC-02DD, U+0304, U+0308, U+1E08-1E09, U+1E0C-1E0F, U+1E14-1E17, U+1E1C-1E1D, U+1E20-1E21, U+1E24-1E25, U+1E2A-1E2B, U+1E2E-1E2F, U+1E36-1E37, U+1E3A-1E3B, U+1E42-1E49, U+1E4C-1E53, U+1E5A-1E5B, U+1E5E-1E69, U+1E6C-1E6F, U+1E78-1E7B, U+1E80-1E85, U+1E8E-1E8F, U+1E92-1E93, U+1E97, U+1E9E, U+1EF2-1EF9, U+2007-200B, U+2010, U+2012-2015, U+2018-201A, U+201E, U+2020-2022, U+2026, U+2030, U+2032-2033, U+2039-203A, U+2044, U+2052, U+20A1, U+20A3-20A4, U+20A6-20A7, U+20A9, U+20AB-20AE, U+20B1-20B2, U+20B4-20B5, U+20B8-20BA, U+20BC-20BD, U+2113, U+2122, U+2212, U+2215",
    },
  ],
});
