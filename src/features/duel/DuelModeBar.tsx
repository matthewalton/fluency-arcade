import { stikPose } from "@/features/coach/stik";
import type { DuelState } from "@/game/duel";
import { strings } from "@/i18n/strings";

import { Button } from "../../components/ui/Button";
import { Stik } from "../coach/Stik.tsx";
import { SoundButton } from "../sound/SoundButton";

import styles from "./game.module.css";

/** The bar above a solo duel's board: BACK, the duel's name, Stik's slot and the sound button. */
export function DuelModeBar({
  state,
  name,
  onMenu,
}: {
  /** What Stik's pose follows; a Typing race run has no outcomes. */
  state: Pick<DuelState, "phase" | "fxKey" | "outcome">;
  /** The minigame's name, or the daily challenge's tag. */
  name: string;
  onMenu: () => void;
}) {
  return (
    <div className={styles.modeBar}>
      <Button
        className={styles.modeButton}
        aria-label={strings.menuAria}
        onClick={onMenu}
      >
        &lt; {strings.nav.back}
      </Button>
      <span className={styles.duelName}>{name}</span>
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
