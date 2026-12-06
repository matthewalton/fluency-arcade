import { RULES } from "@fluency-arcade/core/config/game";
import type { CSSProperties } from "react";

import type { StikPose } from "@/features/coach/stik";

import styles from "./stik.module.css";

/** A reaction never outlasts the shortest feedback band, the pause after a right answer. */
const reactionVars = {
  "--stik-react": `${RULES.hitPauseMs}ms`,
} as CSSProperties;

/**
 * Stik, the joystick character: idles, or plays a reaction once and goes back to
 * idling. Decorative, so the meaning stays in the text around it. Key it by
 * the event (an outcome's `fxKey`) so the same reaction twice plays twice.
 * The placement sizes it by setting `--stik-px`, the size of one art pixel.
 */
export function Stik({
  pose,
  className,
}: {
  pose: StikPose;
  className?: string;
}) {
  return (
    <span
      className={
        className
          ? `${styles.stik} ${styles[pose]} ${className}`
          : `${styles.stik} ${styles[pose]}`
      }
      style={reactionVars}
      aria-hidden="true"
    />
  );
}

/** Stik dizzy above an error message (design round 32, spot 3A). */
export function ErrorStik() {
  return <Stik pose="dizzy" className={styles.error} />;
}
