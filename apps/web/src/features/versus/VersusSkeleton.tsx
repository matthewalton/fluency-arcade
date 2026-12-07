import { VERSUS_MINIGAME_IDS } from "@fluency-arcade/core/game/minigames/shared/ids";
import { getTranslations } from "next-intl/server";

import type { Translator } from "@/i18n/translator";

import { GameIcon } from "../../components/icons/GameIcon";
import { Bar, Skeleton } from "../../components/Skeleton";
import {
  DifficultySkeleton,
  DirectionSkeleton,
  RaceTextSkeleton,
} from "../settings/SettingsSkeletons";

import ar from "../../components/area.module.css";
import tm from "../../components/title.module.css";
import u from "../../components/ui/ui.module.css";
import g from "./versusPick.module.css";

/** The side beside the grid: the settings panel with FIND OPPONENT and CREATE ROOM, JOIN, and the versus record's title over a flat block (accounts only). */
function PlayerSideSkeleton({ t }: { t: Translator }) {
  return (
    <>
      <section className={`${u.panel} ${g.panel}`}>
        <div className={`${tm.settings} ${g.settings}`}>
          <span className={g.label}>{t("difficulty.label").toUpperCase()}</span>
          <div className={g.difficulty}>
            <DifficultySkeleton t={t} />
          </div>
          <span className={`${g.label} ${g.directionLabel}`}>
            {t("versus.direction")}
          </span>
          <div className={g.direction}>
            <DirectionSkeleton />
          </div>
          {/* Typing race's TEXT, kept in its place unseen while another game is picked. */}
          <span className={`${g.label} ${g.textLabel} ${g.hidden}`}>
            {t("versus.text")}
          </span>
          <div className={`${g.raceText} ${g.hidden}`}>
            <RaceTextSkeleton t={t} />
          </div>
          <div className={g.action}>
            <button
              type="button"
              className={`${u.button} ${u.primary} ${g.go}`}
            >
              {t("versus.findButton")}
            </button>
            <button
              type="button"
              className={`${u.button} ${u.primary} ${g.go}`}
            >
              {t("versus.createButton")}
            </button>
          </div>
        </div>
      </section>

      <div className={g.join}>
        <h2 className={g.joinTitle}>{t("versus.joinTitle")}</h2>
        <span className={g.codeField}>
          <input className={g.codeInput} tabIndex={-1} readOnly />
        </span>
        <button type="button" className={`${u.button} ${g.joinButton}`}>
          {t("versus.joinButton")}
        </button>
      </div>

      {/* The record isn't read yet, so its tally shows as a flat block. */}
      <section className={`${ar.dark} ${ar.record} ${g.record}`}>
        <div className={ar.darkHead}>
          <h2 className={ar.darkTitle}>{t("versusRecord.title")}</h2>
          <span className={ar.tally}>
            <Bar width={11} dim />
          </span>
        </div>
        <p className={ar.darkBody}>
          <Bar width={24} dim />
        </p>
      </section>
    </>
  );
}

/**
 * The Versus area while its page loads (round 37, VsPickD), in
 * `VersusArea`'s classes: the game grid (every game, Listening greyed as it
 * is until the browser's voices arrive, and RANDOM), and beside it the
 * settings panel (DIFFICULTY, DIRECTION, FIND OPPONENT and CREATE ROOM),
 * JOIN and the versus record's place. The game and the settings the player
 * chose aren't known yet, so nothing is lit.
 */
export async function VersusSkeleton() {
  const t = await getTranslations();
  const picks = [...VERSUS_MINIGAME_IDS, "random" as const];

  return (
    <Skeleton status={t("nav.loading")}>
      <div className={g.area}>
        <section className={g.games}>
          <h2 className={g.gamesTitle}>{t("versus.game")}</h2>
          <div className={g.scroll}>
            <div className={g.grid}>
              {picks.map((p) => (
                <button
                  key={p}
                  type="button"
                  disabled={p === "listening"}
                  className={`${u.button} ${g.card}`}
                >
                  <GameIcon pick={p} className={g.icon} />
                  <span className={`${g.tick} ${g.tickHidden}`} />
                  <span className={g.name}>
                    {p === "random"
                      ? t("versus.random")
                      : t(`modes.${p}`).toUpperCase()}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <div className={g.side}>
          <PlayerSideSkeleton t={t} />
        </div>
      </div>
    </Skeleton>
  );
}
