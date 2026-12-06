import type { ReactNode } from "react";

import type { Translator } from "@/i18n/translator";

import { SpeakerIcon } from "../../components/icons/SpeakerIcon";
import { Skeleton } from "../../components/Skeleton";

import n from "../../components/nav.module.css";
import u from "../../components/ui/ui.module.css";
import styles from "./game.module.css";
import k from "./keyboard.module.css";

/**
 * A duel's frame while its page or its pack's words load (board
 * GameHeadB*), in `Duel`'s classes: the bar (BACK, Stik's slot, the sound
 * button), the board with its name plate,
 * `hud` (the HUD the game shows), an empty prompt and Word Strike's answer
 * strip. `plate` is the game's name. A plain component taking `t`, so the page's static shell (with the
 * shell's translator) and the screen waiting for its words (with the pack's)
 * show the same frame.
 */
export function DuelSkeleton({
  t,
  plate,
  hud,
}: {
  t: Translator;
  plate: string;
  hud: ReactNode;
}) {
  return (
    <Skeleton status={t("nav.loading")}>
      <div className={styles.screen}>
        <div className={styles.modeBar}>
          <span className={`${u.button} ${styles.modeButton}`}>
            &lt; {t("nav.back")}
          </span>
          <span className={styles.stikSlot} />
          <span
            className={`${u.button} ${u.icon} ${n.soundButton} ${styles.modeSound}`}
          >
            <SpeakerIcon on className={n.soundIcon} />
          </span>
        </div>
        <div className={styles.board}>
          <h1 className={styles.namePlate}>{plate}</h1>
          {hud}
          <div className={styles.promptArea} />
          <div className={styles.controlStrip}>
            <div>
              <div className={styles.typeRow}>
                <span data-focus-field className={styles.answerField}>
                  <input
                    className={`${u.textInput} ${styles.answerInput}`}
                    tabIndex={-1}
                    disabled
                  />
                </span>
                <button
                  type="button"
                  className={`${u.button} ${u.primary} ${styles.goldButton}`}
                  disabled
                >
                  {t("go")}
                </button>
              </div>
              <p className={k.hint} />
            </div>
          </div>
        </div>
      </div>
    </Skeleton>
  );
}
