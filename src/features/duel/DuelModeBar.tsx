import { stikPose } from "@/features/coach/stik";
import type { DuelState } from "@/game/duel";
import { useStrings } from "@/i18n/StringsProvider";

import { Button } from "../../components/ui/Button";
import { Stik } from "../coach/Stik.tsx";
import { SoundButton } from "../sound/SoundButton";

import styles from "./game.module.css";

/** The bar above a solo duel's board, controls only: BACK, Stik's slot and the sound button. The name is on the board's `NamePlate`. */
export function DuelModeBar({
  state,
  onMenu,
}: {
  /** What Stik's pose follows; a Typing race run has no outcomes. */
  state: Pick<DuelState, "phase" | "fxKey" | "outcome">;
  onMenu: () => void;
}) {
  const strings = useStrings();

  return (
    <div className={styles.modeBar}>
      <Button
        className={styles.modeButton}
        aria-label={strings.menuAria}
        onClick={onMenu}
      >
        &lt; {strings.nav.back}
      </Button>
      {/* Stik stands on the board's top edge, in a slot that keeps its room
          in the bar; at game over Stik leaves it for the coach row. */}
      <span className={styles.stikSlot}>
        {state.phase !== "gameOver" && (
          <Stik
            key={state.fxKey}
            pose={stikPose(state.outcome)}
            className={styles.ledgeStik}
          />
        )}
      </span>
      <SoundButton className={styles.modeSound} />
    </div>
  );
}
