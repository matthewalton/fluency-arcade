import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";

import { clockText, raceScore, type RaceState } from "./race";

import r from "./race.module.css";

/** The run's HUD (board A): time left, WPM and accuracy, and the account's best. */
export function RaceHud({
  state,
  secondsLeft,
}: {
  state: RaceState;
  secondsLeft: number;
}) {
  const strings = useStrings();

  const { wpm, accuracy } = raceScore(state);
  const s = strings.race;

  return (
    <div className={r.hud}>
      <div className={r.stats}>
        <span
          role="timer"
          className={r.stat}
          aria-label={fill(s.timeLeftAria, { n: secondsLeft })}
        >
          <ClockIcon />
          <span className={r.value}>{clockText(secondsLeft)}</span>
        </span>
        <span
          role="img"
          className={r.stat}
          aria-label={fill(s.wpmAria, { n: wpm })}
        >
          <span className={`${r.value} ${r.wpm}`}>{wpm}</span>
          <span className={r.unit}>{s.wpm}</span>
        </span>
        <span
          role="img"
          className={`${r.value} ${r.accuracy}`}
          aria-label={fill(s.accuracyAria, { n: accuracy })}
        >
          {fill(s.accuracy, { n: accuracy })}
        </span>
      </div>
      {state.best != null && (
        <span className={r.best}>{fill(s.best, { n: state.best })}</span>
      )}
    </div>
  );
}

/** A pixel clock beside the time left. */
function ClockIcon() {
  return (
    <svg
      viewBox="0 0 9 9"
      className={r.clock}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M3 0h3v1h-3zM1 1h2v1h-2zM6 1h2v1h-2zM0 2h1v5h-1zM8 2h1v5h-1zM1 7h2v1h-2zM6 7h2v1h-2zM3 8h3v1h-3zM4 2h1v3h-1zM5 4h2v1h-2z"
      />
    </svg>
  );
}
