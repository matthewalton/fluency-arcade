import { FUSE_SEGMENTS } from "@fluency-arcade/core/config/game";
import { fuseSegmentOn } from "@fluency-arcade/core/game/roundClock";
import { useTranslations } from "next-intl";

import styles from "./game.module.css";

/**
 * The fuse under the prompt. It burns in from both ends toward the middle.
 * `edge`: Matching pairs' board fuse, running edge to edge along the top of the board.
 * `waiting`: Listening's fuse before the word has been said once, drawn outlined.
 */
export function FuseBar({
  lit,
  active,
  edge = false,
  waiting = false,
  className = "",
}: {
  lit: number;
  active: boolean;
  edge?: boolean;
  waiting?: boolean;
  className?: string;
}) {
  const t = useTranslations();

  return (
    <div
      className={`${styles.fuse} ${edge ? styles.fuseEdge : ""} ${active ? "" : styles.fuseIdle} ${waiting ? styles.fuseWaiting : ""} ${className}`}
      role="meter"
      aria-label={t("timeLeftAria")}
      aria-valuemin={0}
      aria-valuemax={FUSE_SEGMENTS}
      aria-valuenow={lit}
    >
      {Array.from({ length: FUSE_SEGMENTS }, (_, i) => (
        <span
          key={i}
          className={fuseSegmentOn(i, lit) ? styles.fuseOn : undefined}
        />
      ))}
    </div>
  );
}
