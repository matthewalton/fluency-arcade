import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { ArrowNav } from "../../components/ArrowNav";
import { BookIcon } from "../../components/icons/BookIcon";
import { PodiumIcon } from "../../components/icons/PodiumIcon";
import { HEART_PATH } from "../../components/pixelHeart";
import { HubCard, HubCardFace } from "./HubCard";
import { RememberedStudyCard } from "./RememberedStudyCard";
import { VersusCard } from "./VersusCard";

import n from "../../components/nav.module.css";

/** The 8×8 pixel play arrow, as an SVG path on a 0 0 8 8 viewBox, at its left edge like the other cards' icons. */
const PLAY_PATH = "M0 0h1v8h-1zM1 1h1v6h-1zM2 2h1v4h-1zM3 3h1v2h-1z";

/**
 * The hub's cards (boards LayoutCalmHub*, LbHub*): one link to each area,
 * `daily`, the daily challenge's card, then LEADERBOARD. STUDY opens the
 * Wordbook as this browser left it for `packId`, and VERSUS asks a guest to
 * sign in (`VersusCard`); a page's fallback, with no pack or account yet,
 * shows the same cards with STUDY to plain `/wordbook` and VERSUS's frame
 * with its line kept empty, as the DAILY card's is: the line depends on the
 * account, so it is never guessed. Keys: the arrow keys move between the cards (`ArrowNav`), V
 * opens VERSUS.
 */
export async function HubCards({
  daily,
  packId,
}: {
  daily: ReactNode;
  packId?: string;
}) {
  const t = await getTranslations();
  const versus = {
    name: t("nav.versus"),
    line: t("nav.versusLine"),
    icon: (
      <svg
        viewBox="0 0 7 6"
        className={n.cardIcon}
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <path fill="currentColor" d={HEART_PATH} />
      </svg>
    ),
  };
  const study = {
    className: n.cardStudy,
    name: t("nav.study"),
    line: t("nav.studyLine"),
    icon: <BookIcon className={n.cardIcon} />,
  };

  return (
    <ArrowNav className={n.hub} aria-label={t("nav.areasLabel")}>
      <HubCard
        href="/play"
        className={n.cardSingle}
        name={t("nav.single")}
        line={t("nav.singleLine")}
        icon={
          <svg
            viewBox="0 0 8 8"
            className={n.cardIcon}
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            <path fill="currentColor" d={PLAY_PATH} />
          </svg>
        }
      />
      {packId ? (
        <VersusCard {...versus} />
      ) : (
        <div
          className={`${n.card} ${n.cardVersus} ${n.cardIdle}`}
          aria-hidden="true"
        >
          <HubCardFace {...versus} line={"\u00a0"} />
        </div>
      )}
      {packId ? (
        <RememberedStudyCard packId={packId} {...study} />
      ) : (
        <HubCard href="/wordbook" {...study} />
      )}
      {daily}
      <HubCard
        href="/leaderboard"
        className={n.cardLeaderboard}
        name={t("nav.leaderboard")}
        line={t("nav.leaderboardLine")}
        icon={<PodiumIcon className={n.cardIcon} />}
      />
    </ArrowNav>
  );
}
