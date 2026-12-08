import type { Translator } from "@/i18n/translator";

import { ChevronIcon } from "../../components/icons/ChevronIcon";
import { SpeakerIcon } from "../../components/icons/SpeakerIcon";
import { Skeleton } from "../../components/Skeleton";
import { Stik } from "../coach/Stik.tsx";

import n from "../../components/nav.module.css";
import u from "../../components/ui/ui.module.css";
import styles from "./game.module.css";

/**
 * A duel's frame while its page or its pack's words load (board GameHeadB*),
 * in `Duel`'s classes: the bar (BACK, Stik idling on the ledge, the sound
 * button) and the board with its name plate, which says LOADING where the
 * HUD, the prompt and the answer strip will be (Matt, #502). `plate` is the
 * game's name. A plain component taking `t`, so the page's static shell
 * (with the shell's translator) and the screen waiting for its words (with
 * the pack's) show the same frame.
 */
export function DuelSkeleton({ t, plate }: { t: Translator; plate: string }) {
  return (
    <Skeleton status={t("nav.loading")}>
      <div className={styles.screen}>
        <div className={styles.modeBar}>
          <span className={`${u.button} ${styles.modeButton}`}>
            <ChevronIcon className={styles.backChevron} />
            {t("nav.back")}
          </span>
          <span className={styles.stikSlot}>
            <Stik pose="idle" className={styles.ledgeStik} />
          </span>
          <span
            className={`${u.button} ${u.icon} ${n.soundButton} ${styles.modeSound}`}
          >
            <SpeakerIcon on className={n.soundIcon} />
          </span>
        </div>
        <div className={styles.board}>
          <h1 className={styles.namePlate}>{plate}</h1>
          <div className={styles.boardLoading}>{t("nav.loading")}</div>
        </div>
      </div>
    </Skeleton>
  );
}
