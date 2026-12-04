import { RACE } from "@/config/game";
import { clockText } from "@/game/minigames/typing-race/race";
import { ClockIcon } from "@/game/minigames/typing-race/RaceHud";
import { fill, strings } from "@/i18n/strings";

import type { RaceProgress } from "./versusRace";

import r from "@/game/minigames/typing-race/race.module.css";

import vr from "./versusRace.module.css";

/** How full a progress lane is, in percent: full at `RACE.laneWords` words finished. */
const laneFill = (finished: number) =>
  Math.min(100, Math.round((finished / RACE.laneWords) * 100));

/**
 * The versus race's HUD (board TrVsDesk): YOU and your words right, the
 * time left, the rival's words right and name; under it a progress lane per
 * seat in the seat colours, the rival's dashed.
 */
export function VersusRaceHud({
  you,
  rival,
  rivalName,
  secondsLeft,
}: {
  you: RaceProgress;
  rival: RaceProgress;
  rivalName: string;
  secondsLeft: number;
}) {
  const s = strings.race;

  return (
    <>
      <div className={vr.hud}>
        <span className={vr.who}>
          <span className={vr.youName}>{strings.you}</span>
          <span
            role="img"
            className={`${vr.chip} ${vr.youChip}`}
            aria-label={fill(s.wordsRightAria, {
              name: strings.you,
              n: you.right,
            })}
          >
            {you.right}
          </span>
        </span>
        <span
          role="timer"
          className={r.stat}
          aria-label={fill(s.timeLeftAria, { n: secondsLeft })}
        >
          <ClockIcon />
          <span className={r.value}>{clockText(secondsLeft)}</span>
        </span>
        <span className={`${vr.who} ${vr.rivalSide}`}>
          <span
            role="img"
            className={`${vr.chip} ${vr.rivalChip}`}
            aria-label={fill(s.wordsRightAria, {
              name: rivalName,
              n: rival.right,
            })}
          >
            {rival.right}
          </span>
          <span className={vr.rivalName}>{rivalName}</span>
        </span>
      </div>
      <div
        role="img"
        className={vr.lanes}
        aria-label={fill(s.lanesAria, {
          you: you.finished,
          rival: rivalName,
          theirs: rival.finished,
        })}
      >
        <span className={vr.lane}>
          <span
            className={`${vr.fill} ${vr.youFill}`}
            style={{ width: `${laneFill(you.finished)}%` }}
          />
        </span>
        <span className={vr.lane}>
          <span
            className={`${vr.fill} ${vr.rivalFill}`}
            style={{ width: `${laneFill(rival.finished)}%` }}
          />
        </span>
      </div>
    </>
  );
}
