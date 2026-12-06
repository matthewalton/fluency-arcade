import type { DuelState } from "@fluency-arcade/core/game/duel";
import { useTranslations } from "next-intl";

import { stikPose } from "@/features/coach/stik";

import { Button } from "../../components/ui/Button";
import { Stik } from "../coach/Stik.tsx";
import { SoundButton } from "../sound/SoundButton";

import styles from "./game.module.css";

/** The bar above a solo duel's board, controls only: BACK, Stik's slot and the sound button. The name is on the board's `NamePlate`. */
export function DuelModeBar({
  state,
  onMenu,
  stikStays = false,
}: {
  /** What Stik's pose follows; a Typing race run has no outcomes. */
  state: Pick<DuelState, "phase" | "fxKey" | "outcome">;
  onMenu: () => void;
  /** Stik stays on the ledge at game over, idle: DAILY DONE has no coach row (round 45, DdADoneDesk). */
  stikStays?: boolean;
}) {
  const t = useTranslations();

  const over = state.phase === "gameOver";

  return (
    <div className={styles.modeBar}>
      <Button
        className={styles.modeButton}
        aria-label={t("menuAria")}
        onClick={onMenu}
      >
        &lt; {t("nav.back")}
      </Button>
      {/* Stik stands on the board's top edge, in a slot that keeps its room
          in the bar; at game over Stik leaves it for the coach row. */}
      <span className={styles.stikSlot}>
        {(!over || stikStays) && (
          <Stik
            key={state.fxKey}
            pose={stikPose(over ? null : state.outcome)}
            className={styles.ledgeStik}
          />
        )}
      </span>
      <SoundButton className={styles.modeSound} />
    </div>
  );
}
