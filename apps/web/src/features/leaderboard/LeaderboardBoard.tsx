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

import game from "../duel/game.module.css";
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
  resetsInLabel,
  onOpenSignIn,
}: {
  period: Period;
  board: Board;
  /** The pack's language name, heading the board on a phone. */
  language: LangText;
  /** THIS WEEK's countdown to the Monday reset ("RESETS IN 4D 6H"). */
  resetsIn: string;
  /** The same countdown spelled out for screen readers ("Resets in 4 days 6 hours"). */
  resetsInLabel: string;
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
        {period === "week" && (
          <span className={lb.reset}>
            <span aria-hidden="true">{resetsIn}</span>
            <span className={game.srOnly}>{resetsInLabel}</span>
          </span>
        )}
        <LangSpan t={language} className={lb.language} />
        <span className={lb.roundsLabel} aria-hidden="true">
          {t("leaderboard.rounds")}
        </span>
      </div>
      {board.top.length > 0 ? (
        <ol className={lb.list}>
          {board.top.map((entry) => (
            <li
              key={entry.username}
              className={`${lb.row} ${isYou(entry, board.you) ? lb.rowYou : ""}`}
            >
              {/* One sentence for screen readers, like the pinned row; the cells are hidden from them. */}
              <span className={game.srOnly}>
                {t("leaderboard.rowAria", {
                  rank: entry.rank,
                  name: entry.username,
                  rounds: entry.rounds,
                })}
              </span>
              <span
                className={`${lb.rank} ${entry.rank === 1 ? lb.rankFirst : entry.rank <= 3 ? lb.rankTop : ""}`}
                aria-hidden="true"
              >
                {entry.rank}
              </span>
              <span className={lb.name} aria-hidden="true">
                {entry.username}
              </span>
              <span className={lb.score} aria-hidden="true">
                {entry.rounds}
              </span>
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
  // A ranked row reads as one sentence; the visible rank, name and rounds are hidden from screen readers.
  const ranked = you.kind === "ranked";

  return (
    <div
      className={`${lb.you} ${ranked ? lb.youRanked : ""}`}
      role="group"
      aria-label={t("leaderboard.yourRow")}
    >
      {ranked && (
        <span className={game.srOnly}>
          {t("leaderboard.rowAria", {
            rank: you.rank,
            name: you.username,
            rounds: you.rounds,
          })}
        </span>
      )}
      <span className={lb.rank} aria-hidden={ranked || undefined}>
        {ranked ? you.rank : t("leaderboard.noRank")}
      </span>
      <span
        className={`${lb.name} ${lb.youName} ${you.kind === "signIn" ? lb.youGuest : ""}`}
        aria-hidden={ranked || undefined}
      >
        {you.kind === "signIn" ? t("leaderboard.you") : you.username}
      </span>
      {ranked && (
        <span className={lb.score} aria-hidden="true">
          {you.rounds}
        </span>
      )}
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
