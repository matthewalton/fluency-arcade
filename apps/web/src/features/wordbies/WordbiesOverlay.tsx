import {
  waveOf,
  type WordbiesState,
} from "@fluency-arcade/core/features/wordbies/wordbies";
import { useTranslations } from "next-intl";

import { ReadyStart } from "../duel/ReadyStart";

import styles from "../duel/game.module.css";
import w from "./wordbies.module.css";

/** Over the scene: START on the ready screen, then 3 · 2 · 1 · GO!, and the WAVE band as each wave after the first sets off (`Wd53ADeskWave`). */
export function WordbiesOverlay({
  state,
  onStart,
}: {
  state: WordbiesState;
  onStart: () => void;
}) {
  const t = useTranslations();

  const { phase, count, bandUntil, wave } = state;

  if (phase === "idle") {
    return (
      <div className={w.overlay}>
        <ReadyStart onStart={onStart} />
      </div>
    );
  }

  return (
    <div className={w.overlay} role="status" aria-live="assertive">
      {phase === "countdown" && (
        <span
          key={count}
          className={
            count > 0 ? `${styles.countNumber} ${w.countLight}` : styles.countGo
          }
        >
          {count > 0 ? count : t("countdownGo")}
        </span>
      )}
      {bandUntil !== null && (
        <span className={w.band}>
          <span className={w.bandTitle}>{t("wordbies.wave", { n: wave })}</span>
          <span className={w.bandLine}>
            {t("wordbies.waveLine", { n: waveOf(wave).size })}
          </span>
        </span>
      )}
    </div>
  );
}
