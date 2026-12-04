import styles from "./gameOver.module.css";

/** Beside the accepted answer. */
export function TickIcon() {
  return (
    <svg
      viewBox="0 0 7 7"
      className={styles.icon}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="var(--player-ink)"
        d="M6 1h1v1h-1zM5 2h1v1h-1zM4 3h1v1h-1zM0 3h1v1h-1zM1 4h1v1h-1zM3 4h1v1h-1zM2 5h1v1h-1z"
      />
    </svg>
  );
}

/** Beside the answer the player gave. */
export function CrossIcon() {
  return (
    <svg
      viewBox="0 0 7 7"
      className={styles.icon}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="var(--wrong-ink)"
        d="M0 0h2v1h-2zM5 0h2v1h-2zM1 1h2v1h-2zM4 1h2v1h-2zM2 2h3v1h-3zM3 3h1v1h-1zM2 4h3v1h-3zM1 5h2v1h-2zM4 5h2v1h-2zM0 6h2v1h-2zM5 6h2v1h-2z"
      />
    </svg>
  );
}

/** Beside TOO SLOW. */
export function ClockIcon() {
  return (
    <svg
      viewBox="0 0 7 7"
      className={styles.icon}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="var(--muted)"
        d="M2 0h3v1h-3zM1 1h1v1h-1zM5 1h1v1h-1zM0 2h1v3h-1zM6 2h1v3h-1zM3 2h1v2h1v1h-2zM1 5h1v1h-1zM5 5h1v1h-1zM2 6h3v1h-3z"
      />
    </svg>
  );
}
