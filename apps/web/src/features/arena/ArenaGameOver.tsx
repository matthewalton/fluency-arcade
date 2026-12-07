import { useTranslations } from "next-intl";

import { LangSpan } from "../../components/LangSpan";
import type { ArenaView } from "./arena";

import styles from "../duel/game.module.css";
import v from "../versus/versus.module.css";
import a from "./arena.module.css";

/** A rating change as game over shows it: +14 or −11. */
const signed = (d: number) => (d >= 0 ? `+${String(d)}` : `−${String(-d)}`);

/**
 * Arena game over in the duel frame (boards ArAWinDesk, ArALoseDesk): WIN or
 * LOSE with hearts left or who won, the Arena rating after it and its change,
 * and the words that cost this player hearts (HIT HARDEST).
 */
export function ArenaGameOver({
  view,
  rivalName,
}: {
  view: ArenaView;
  rivalName: string;
}) {
  const t = useTranslations();
  const over = view.over;

  if (!over) {
    return null;
  }

  const won = over.winner === "you";
  const delta = over.ratingAfter.you - view.you.rating;
  const tag = won
    ? over.reason === "left"
      ? t("arena.rivalLeft")
      : t("arena.heartsLeft", { n: view.hearts.you })
    : over.reason === "left"
      ? t("arena.youLeft")
      : t("arena.rivalWins", { rival: rivalName });

  return (
    <div className={`${styles.gameOver} ${v.over} ${a.over}`} role="status">
      <div className={v.overSummary}>
        <span className={`${v.overTag} ${won ? v.overTagWin : v.overTagLose}`}>
          {tag}
        </span>
        <span className={v.overTitle}>
          {won ? t("arena.youWin") : t("arena.youLose")}
        </span>
        <span className={a.overRating}>
          <span className={v.roundsHeading}>{t("arena.ratingLabel")}</span>
          <span className={a.overRatingAfter}>{over.ratingAfter.you}</span>
          <span
            className={`${a.overDelta} ${delta >= 0 ? v.overTagWin : v.overTagLose}`}
          >
            {signed(delta)}
          </span>
        </span>
      </div>
      <div className={a.missed}>
        <span className={v.roundsHeading}>{t("arena.hitHardest")}</span>
        {over.missed.length === 0 ? (
          <span className={a.missedNone}>{t("arena.noneMissed")}</span>
        ) : (
          <ul className={a.missedList}>
            {over.missed.map((m, i) => (
              // Index key: the list is fixed once the match has ended.
              <li key={i} className={a.missedItem}>
                <LangSpan t={m.prompt} className={a.missedPrompt} />
                <LangSpan t={m.reveal} className={a.missedReveal} />
                <span className={a.missedTag}>
                  {m.reason === "timeout"
                    ? t("arena.tooSlow")
                    : t("arena.wrong")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
