import { getTranslations } from "next-intl/server";

import { ArrowNav } from "../../components/ArrowNav";
import { Stik } from "../coach/Stik.tsx";
import { Door } from "../multiplayer/MultiplayerDoors";

import m from "../multiplayer/multiplayer.module.css";
import d from "./doors.module.css";

/** The MINIGAMES door's 8×8 pixel play arrow (board Wd53Doors). */
const PLAY_PATH =
  "M1 0h2v1h-2zM1 1h3v1h-3zM1 2h4v1h-4zM1 3h5v2h-5zM1 5h4v1h-4zM1 6h3v1h-3zM1 7h2v1h-2z";

/** A score as the four digits the game shows (0042). */
const padScore = (score: number) => String(score).padStart(4, "0");

/** The WORDBIES door's window: the graveyard, Stik idling and a Wordbie walking in with its word, and an account's BEST. */
async function WordbiesScene({ best }: { best: number | null | undefined }) {
  const t = await getTranslations();

  return (
    <span className={d.scene}>
      <Stik pose="idle" className={d.stik} />
      <span className={d.walker} aria-hidden="true">
        <span className={d.tag} lang="en">
          {t("singlePlayer.sceneWord")}
        </span>
        <span className={d.wordbie} />
      </span>
      {best != null && (
        <span className={d.best}>
          <span className={d.bestNum}>{padScore(best)}</span>
          <span className={d.bestLabel}>{t("singlePlayer.best")}</span>
        </span>
      )}
    </span>
  );
}

/**
 * The Single player doors page's two doors (round 53, `Wd53Doors`, option A):
 * WORDBIES opens a Wordbies run and shows an account's best score in the
 * current pack; MINIGAMES opens the minigames area. `best` is null for a
 * guest and undefined in the page's fallback, which shows no plate either.
 */
export async function SinglePlayerDoors({ best }: { best?: number | null }) {
  const t = await getTranslations();

  return (
    <ArrowNav
      className={`${m.doors} ${d.doors}`}
      aria-label={t("singlePlayer.modesLabel")}
    >
      <Door
        href="/wordbies"
        className={d.doorWordbies}
        icon={<WordbiesScene best={best} />}
        name={t("wordbies.name")}
        line={t("singlePlayer.wordbiesLine")}
        action={t("singlePlayer.wordbiesAction")}
      />
      <Door
        href="/play"
        className={d.doorMinigames}
        icon={
          <svg
            viewBox="0 0 8 8"
            className={m.doorIcon}
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            <path fill="currentColor" d={PLAY_PATH} />
          </svg>
        }
        name={t("singlePlayer.minigames")}
        line={t("singlePlayer.minigamesLine")}
        action={t("singlePlayer.minigamesAction")}
      />
    </ArrowNav>
  );
}
