import type { DuelState } from "@/game/duel";
import type { VersusBandView } from "@/game/versusBand";
import type { PackShell } from "@/packs/types";

import { LangSpan } from "./LangSpan";

import styles from "./game.module.css";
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
}: {
  state: DuelState;
  pack: PackShell;
  band: VersusBandView | null;
}) {
  const target = pack.meta.target;

  return (
    <div className={styles.bandSlot} role="status" aria-live="polite">
      {band && (
        <div
          key={`${state.phase}-${String(state.fxKey)}-${band.label}`}
          className={`${styles.band} ${TONES[band.tone]}`}
        >
          <span className={styles.bandLabel}>{band.label}</span>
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
