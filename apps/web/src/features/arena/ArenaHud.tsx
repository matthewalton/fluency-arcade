import type { DuelState } from "@fluency-arcade/core/game/duel";
import { useTranslations } from "next-intl";

import { HeartRow } from "../../components/ui/PixelHeart";
import { ArenaCharge } from "./ArenaCharge";

import styles from "../duel/game.module.css";
import a from "./arena.module.css";

/** The board's HUD in Arena: your hearts and YOU on the left, your charge on the right (board ArASentDesk; the rival's hearts and charge are on their strip). */
export function ArenaHud({
  state,
  charge,
  sending,
}: {
  state: DuelState;
  charge: number;
  /** Your answer on screen is sending an attack. */
  sending: boolean;
}) {
  const t = useTranslations();
  const { hearts, maxHearts, outcome, fxKey, phase } = state;
  const breaking =
    phase === "resolving" && outcome?.loser === "you" ? hearts.you : null;

  return (
    <div className={`${styles.hud} ${a.hud}`}>
      <div className={styles.hudSide}>
        <HeartRow
          count={hearts.you}
          max={maxHearts}
          color="var(--player)"
          breakingIndex={breaking}
          fxKey={fxKey}
          label={t("heartsAria", {
            who: t("you"),
            n: hearts.you,
            max: maxHearts,
          })}
        />
        <span className={styles.hudLabel}>{t("you")}</span>
      </div>
      <ArenaCharge
        charge={charge}
        label={t("arena.yourCharge")}
        onStrip={false}
        sending={sending}
      />
    </div>
  );
}
