import styles from "../features/duel/game.module.css";

/**
 * The daily challenge's fallback while its Suspense hole reads the chosen
 * pack: the empty dark grid at full height, as the daily duel itself shows
 * until its words load. Other pages show their own frames
 * (`ScreenFallbacks`).
 */
export function PageSkeleton() {
  return <div className={styles.page} aria-busy="true" />;
}
