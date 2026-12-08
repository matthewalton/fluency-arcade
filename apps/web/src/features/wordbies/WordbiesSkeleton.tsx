import type { Translator } from "@/i18n/translator";

import { ChevronIcon } from "../../components/icons/ChevronIcon";
import { SpeakerIcon } from "../../components/icons/SpeakerIcon";
import { Skeleton } from "../../components/Skeleton";

import n from "../../components/nav.module.css";
import u from "../../components/ui/ui.module.css";
import styles from "../duel/game.module.css";
import w from "./wordbies.module.css";

/**
 * A Wordbies run's frame while its page or the pack's words load, in
 * `Wordbies`' classes: the bar (BACK and the sound button) and the board
 * with its name plate, saying LOADING where the HUD, the scene and the
 * input will be (as `DuelSkeleton` does for a duel).
 */
export function WordbiesSkeleton({ t }: { t: Translator }) {
  return (
    <Skeleton status={t("nav.loading")}>
      <div className={`${styles.screen} ${w.screen}`}>
        <div className={styles.modeBar}>
          <span className={`${u.button} ${styles.modeButton}`}>
            <ChevronIcon className={styles.backChevron} />
            {t("nav.back")}
          </span>
          <span
            className={`${u.button} ${u.icon} ${n.soundButton} ${styles.modeSound}`}
          >
            <SpeakerIcon on className={n.soundIcon} />
          </span>
        </div>
        <div className={`${styles.board} ${w.board}`}>
          <h1 className={styles.namePlate}>{t("wordbies.name")}</h1>
          <div className={styles.boardLoading}>{t("nav.loading")}</div>
        </div>
      </div>
    </Skeleton>
  );
}
