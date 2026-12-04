import type { GauntletRun } from "@/features/gauntlet/gauntlet";
import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";

import g from "../gauntlet/gauntlet.module.css";

/** As a Gauntlet round starts (round 38, option A): a dark band across the board with the round's number and its game's name. */
export function RoundStart({ run }: { run: GauntletRun }) {
  const strings = useStrings();

  const name = run.game ? (strings.modes[run.game] ?? run.game) : "";

  return (
    <div className={g.roundStart} role="status">
      <div key={run.round} className={g.band}>
        <span className={g.bandRound}>
          {fill(strings.gauntlet.roundStart, { n: run.round })}
        </span>
        <span className={g.bandGame}>{name.toUpperCase()}</span>
      </div>
    </div>
  );
}
