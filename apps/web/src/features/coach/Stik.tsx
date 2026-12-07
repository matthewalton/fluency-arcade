import { RULES } from "@fluency-arcade/core/config/game";
import type { CSSProperties } from "react";

import type { StikPose } from "@/features/coach/stik";

import styles from "./stik.module.css";

/**
 * Stik, the joystick character: idles, or plays a reaction once and goes back to
 * idling. Decorative, so the meaning stays in the text around it. Key it by
 * the event (an outcome's `fxKey`) so the same reaction twice plays twice.
 * A one-off reaction plays over `reactMs`, its feedback band's length (the
 * pause after a right answer unless told).
 * The placement sizes it by setting `--stik-px`, the size of one art pixel.
 */
export function Stik({
  pose,
  reactMs = RULES.hitPauseMs,
  className,
}: {
  pose: StikPose;
  reactMs?: number;
  className?: string;
}) {
  return (
    <span
      className={
        className
          ? `${styles.stik} ${styles[pose]} ${className}`
          : `${styles.stik} ${styles[pose]}`
      }
      style={{ "--stik-react": `${reactMs}ms` } as CSSProperties}
      aria-hidden="true"
    />
  );
}

/** Stik dizzy above an error message (design round 32, spot 3A). */
export function ErrorStik() {
  return <Stik pose="dizzy" className={styles.error} />;
}
