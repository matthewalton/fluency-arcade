import type { VersusBandView } from "@fluency-arcade/core/features/versus/versusBand";
import { LOCKOUT_PIPS } from "@fluency-arcade/core/features/versus/versusPairsView";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";

import { LangSpan, wordBreakStyle } from "../../components/LangSpan";

import styles from "../duel/game.module.css";
import v from "./versus.module.css";

const TONES: Record<VersusBandView["tone"], string> = {
  right: styles.bandRight,
  wrong: styles.bandWrong,
  none: styles.bandStage,
  out: v.bandOut,
};

/** The band over the prompt: who got it first, or that nobody did, or that you're out of this round. */
export function VersusBand({
  state,
  pack,
  band,
  cover = false,
}: {
  state: DuelState;
  pack: PackShell;
  band: VersusBandView | null;
  /** Sentence building: the band covers the whole strip, as solo's does, and a whole sentence wraps in it. */
  cover?: boolean;
}) {
  const t = useTranslations();

  const target = pack.meta.target;

  return (
    <div
      className={`${styles.bandSlot} ${cover ? styles.bandCover : ""}`}
      style={cover ? wordBreakStyle(state.round.answerLang) : undefined}
      role="status"
      aria-live="polite"
    >
      {band && (
        <div
          key={`${state.phase}-${String(state.fxKey)}-${band.label}`}
          className={`${styles.band} ${TONES[band.tone]}`}
        >
          <span className={styles.bandLabel}>{band.label}</span>
          {band.pips != null && (
            <span
              role="img"
              aria-label={t("versus.lockoutAria")}
              className={v.pips}
            >
              {Array.from({ length: LOCKOUT_PIPS }, (_, i) => (
                // Fixed count while shown: index keys are stable here.
                <span
                  key={i}
                  className={`${v.pip} ${i < (band.pips ?? 0) ? v.pipLit : ""}`}
                />
              ))}
            </span>
          )}
          {band.line != null && (
            <span className={styles.bandWord}>{band.line}</span>
          )}
          {band.word && (
            <span className={styles.bandWord}>
              {band.word === "cheer" ? (
                <span lang={target.code} dir={target.dir}>
                  {pack.feedback.correct}
                </span>
              ) : (
                <LangSpan t={state.round.reveal} />
              )}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
