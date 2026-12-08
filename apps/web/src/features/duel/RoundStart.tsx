import type { GauntletRun } from "@fluency-arcade/core/features/gauntlet/gauntlet";
import { modeName } from "@fluency-arcade/core/game/modeName";
import { useTranslations } from "next-intl";

import g from "../gauntlet/gauntlet.module.css";

/** As a Gauntlet round starts (round 38, option A): a dark band across the board with the round's number and its game's name. */
export function RoundStart({ run }: { run: GauntletRun }) {
  const t = useTranslations();

  const name = run.game ? modeName(t, run.game) : "";

  return (
    <div className={g.roundStart} role="status">
      <div key={run.round} className={g.band}>
        <span className={g.bandRound}>
          {t("gauntlet.roundStart", { n: run.round })}
        </span>
        <span className={g.bandGame}>{name.toUpperCase()}</span>
      </div>
    </div>
  );
}
