import { FUSE_SEGMENTS } from "@/config/game";
import { strings } from "@/i18n/strings";

import styles from "./game.module.css";

/**
 * The fuse under the prompt. It burns in from both ends toward the middle.
 * `edge`: Matching pairs' board fuse, running edge to edge along the top of the board.
 */
export function FuseBar({
  lit,
  active,
  edge = false,
}: {
  lit: number;
  active: boolean;
  edge?: boolean;
}) {
  const mid = (FUSE_SEGMENTS - 1) / 2;

  return (
    <div
      className={`${styles.fuse} ${edge ? styles.fuseEdge : ""} ${active ? "" : styles.fuseIdle}`}
      role="meter"
      aria-label={strings.timeLeftAria}
      aria-valuemin={0}
      aria-valuemax={FUSE_SEGMENTS}
      aria-valuenow={lit}
    >
      {Array.from({ length: FUSE_SEGMENTS }, (_, i) => (
        <span
          key={i}
          className={Math.abs(i - mid) < lit / 2 ? styles.fuseOn : undefined}
        />
      ))}
    </div>
  );
}
