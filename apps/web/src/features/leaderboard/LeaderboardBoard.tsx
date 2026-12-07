import {
  type Board,
  isYou,
  type Period,
  type YourRow,
} from "@fluency-arcade/core/features/leaderboard/leaderboard";
import type { LangText } from "@fluency-arcade/core/game/types";
import { useTranslations } from "next-intl";

import { LangSpan } from "../../components/LangSpan";
import { Button } from "../../components/ui/Button";
import { TabPanel } from "../../components/ui/Tabs";
import { GauntletLink } from "./GauntletLink";

import lb from "./leaderboard.module.css";

/**
 * One period's board (board LbCDesk): its title, the top 10 and the row
 * pinned under it. Always rendered as a tab panel: side by side both show
 * and the tabs are hidden; on a phone only the chosen tab's shows (CSS).
 */
export function LeaderboardBoard({
  period,
  board,
  language,
  resetsIn,
  onOpenSignIn,
}: {
  period: Period;
  board: Board;
  /** The pack's language name, heading the board on a phone. */
  language: LangText;
  /** THIS WEEK's countdown to the Monday reset ("RESETS IN 4D 6H"). */
  resetsIn: string;
  onOpenSignIn: () => void;
}) {
  const t = useTranslations();

  return (
    <TabPanel
      value={period}
      forceMount
      className={`${lb.board} ${period === "week" ? lb.boardWeek : ""}`}
    >
      <div className={lb.head}>
        <h2 className={lb.title}>{t(`leaderboard.periods.${period}`)}</h2>
        {period === "week" && <span className={lb.reset}>{resetsIn}</span>}
        <LangSpan t={language} className={lb.language} />
        <span className={lb.roundsLabel}>{t("leaderboard.rounds")}</span>
      </div>
      {board.top.length > 0 ? (
        <ol className={lb.list}>
          {board.top.map((entry) => (
            <li
              key={entry.username}
              className={`${lb.row} ${isYou(entry, board.you) ? lb.rowYou : ""}`}
            >
              <span
                className={`${lb.rank} ${entry.rank === 1 ? lb.rankFirst : entry.rank <= 3 ? lb.rankTop : ""}`}
              >
                {entry.rank}
              </span>
              <span className={lb.name}>{entry.username}</span>
              <span className={lb.score}>{entry.rounds}</span>
            </li>
          ))}
        </ol>
      ) : (
        <div className={lb.empty}>
          <p className={lb.emptyText}>{t("leaderboard.empty")}</p>
          <GauntletLink
            label={t("leaderboard.start")}
            className={lb.rowButton}
          />
        </div>
      )}
      <span className={lb.dots} aria-hidden="true" />
      <PinnedRow you={board.you} onOpenSignIn={onOpenSignIn} />
    </TabPanel>
  );
}

/** The viewer's own row under the top 10: their rank and best, START GAUNTLET with no run yet, or SIGN IN for a guest. */
function PinnedRow({
  you,
  onOpenSignIn,
}: {
  you: YourRow;
  onOpenSignIn: () => void;
}) {
  const t = useTranslations();

  return (
    <div
      className={`${lb.you} ${you.kind === "ranked" ? lb.youRanked : ""}`}
      role="group"
      aria-label={t("leaderboard.yourRow")}
    >
      <span className={lb.rank}>
        {you.kind === "ranked" ? you.rank : t("leaderboard.noRank")}
      </span>
      <span
        className={`${lb.name} ${lb.youName} ${you.kind === "signIn" ? lb.youGuest : ""}`}
      >
        {you.kind === "signIn" ? t("leaderboard.you") : you.username}
      </span>
      {you.kind === "ranked" && <span className={lb.score}>{you.rounds}</span>}
      {you.kind === "start" && (
        <GauntletLink label={t("leaderboard.start")} className={lb.rowButton} />
      )}
      {you.kind === "signIn" && (
        <Button
          variant="outlined"
          className={`${lb.rowButton} ${lb.signIn}`}
          onClick={onOpenSignIn}
        >
          {t("leaderboard.signIn")}
        </Button>
      )}
    </div>
  );
}
