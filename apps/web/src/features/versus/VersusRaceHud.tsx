import { RACE } from "@fluency-arcade/core/config/game";
import type { RaceProgress } from "@fluency-arcade/core/features/versus/versusRace";
import { clockText } from "@fluency-arcade/core/game/minigames/typing-race/race";
import { useTranslations } from "next-intl";

import { ClockIcon } from "@/game/minigames/typing-race/RaceHud";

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
  const t = useTranslations();

  return (
    <>
      <div className={vr.hud}>
        <span className={vr.who}>
          <span className={vr.youName}>{t("you")}</span>
          <span
            role="img"
            className={`${vr.chip} ${vr.youChip}`}
            aria-label={t("race.wordsRightAria", {
              name: t("you"),
              n: you.right,
            })}
          >
            {you.right}
          </span>
        </span>
        <span
          role="timer"
          className={r.stat}
          aria-label={t("race.timeLeftAria", { n: secondsLeft })}
        >
          <ClockIcon />
          <span className={r.value}>{clockText(secondsLeft)}</span>
        </span>
        <span className={`${vr.who} ${vr.rivalSide}`}>
          <span
            role="img"
            className={`${vr.chip} ${vr.rivalChip}`}
            aria-label={t("race.wordsRightAria", {
              name: rivalName,
              n: rival.right,
            })}
          >
            {rival.right}
          </span>
          <span className={vr.rivalName}>{rivalName}</span>
        </span>
      </div>
      <RaceLanes you={you} rival={rival} rivalName={rivalName} />
    </>
  );
}

/** A progress lane per seat in the seat colours, the rival's dashed. */
function RaceLanes({
  you,
  rival,
  rivalName,
}: {
  you: RaceProgress;
  rival: RaceProgress;
  rivalName: string;
}) {
  const t = useTranslations();

  return (
    <div
      role="img"
      className={vr.lanes}
      aria-label={t("race.lanesAria", {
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
  );
}
