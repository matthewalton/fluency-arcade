import styles from "./game.module.css";

const SPARKS = 8;

/** Pixel sparks that burst off what was answered on a comeback; placed by the stylesheet. */
export function ComebackSparks() {
  return (
    <span className={styles.sparks} aria-hidden="true">
      {Array.from({ length: SPARKS }, (_, i) => (
        <span key={i} className={styles.spark} />
      ))}
    </span>
  );
}
