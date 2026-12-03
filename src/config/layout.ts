/**
 * The three layouts (design canvas rounds 23 to 25): phone under 600px wide,
 * tablet from 600 to 1199px (portrait and landscape), desktop from 1200px.
 * CSS media queries can't read these, so they repeat the numbers with a
 * comment pointing here (`src/app/globals.css`, `nav.module.css`,
 * `account.module.css`).
 */
const BREAKPOINTS = {
  /** Narrowest tablet layout, in CSS px. */
  tablet: 600,
  /** Narrowest desktop layout, in CSS px. */
  desktop: 1200,
} as const;

/** Matches the phone layout, for `matchMedia`. */
export const PHONE_QUERY = `(width < ${BREAKPOINTS.tablet}px)`;

/** Matches the desktop layout, for `matchMedia`; under it the Single player cards are a carousel. */
export const DESKTOP_QUERY = `(width >= ${BREAKPOINTS.desktop}px)`;
