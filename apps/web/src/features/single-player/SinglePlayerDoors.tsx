import { getTranslations } from "next-intl/server";

import { ArrowNav } from "../../components/ArrowNav";
import { Door } from "../../components/Door";
import { GameIcon } from "../../components/icons/GameIcon";
import type { GamePick } from "../../game/gameCards";
import { modeName } from "../../i18n/translator";
import { Stik } from "../coach/Stik.tsx";

import doors from "../../components/doors.module.css";
import d from "./doors.module.css";

/** The minigames whose cards stand in the MINIGAMES door's window, left to right. */
const SCENE_GAMES: GamePick[] = ["word-strike", "gap-guard", "listening"];

/** A score as the four digits the game shows (0042). */
const padScore = (score: number) => String(score).padStart(4, "0");

/** The WORDBIES door's window: the graveyard, Stik idling and a Wordbie walking in with its word, and an account's BEST. */
async function WordbiesScene({ best }: { best: number | null | undefined }) {
  const t = await getTranslations();

  return (
    <span className={d.scene}>
      <Stik pose="idle" className={d.stik} />
      <span className={d.walker} aria-hidden="true">
        <span className={d.tag}>{t("singlePlayer.sceneWord")}</span>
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

/** The MINIGAMES door's window, the size of WORDBIES': Stik on the dark grid beside three minigames' cards, each with its game icon and name. */
async function MinigamesScene() {
  const t = await getTranslations();

  return (
    <span className={`${d.scene} ${d.sceneGames}`} aria-hidden="true">
      <Stik pose="idle" className={d.stik} />
      <span className={d.cards}>
        {SCENE_GAMES.map((game) => (
          <span key={game} className={d.card}>
            <GameIcon pick={game} className={d.cardIcon} />
            <span className={d.cardName}>{modeName(t, game)}</span>
          </span>
        ))}
      </span>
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
      className={`${doors.doors} ${d.doors}`}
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
        icon={<MinigamesScene />}
        name={t("singlePlayer.minigames")}
        line={t("singlePlayer.minigamesLine")}
        action={t("singlePlayer.minigamesAction")}
      />
    </ArrowNav>
  );
}
