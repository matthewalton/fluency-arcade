import styles from "./game.module.css";

/**
 * What a page shows while its Suspense hole reads the chosen pack: the empty
 * dark grid at full height, never a screen in the wrong language. The screen
 * replaces it whole, so nothing moves.
 */
export function PageSkeleton() {
  return <div className={styles.page} aria-busy="true" />;
}
