"use client";

import { seatName } from "@fluency-arcade/core/features/versus/seatName";
import {
  matchEnded,
  mayChangeSettings,
  otherSeat,
  type RoomSnapshot,
  roundsWon,
  type Seat,
} from "@fluency-arcade/core/features/versus/versus";
import type { RoomChoice } from "@fluency-arcade/core/features/versus/versusRounds";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";

import { RoomSettingsLine } from "./RoomSettings";

import styles from "../duel/game.module.css";
import v from "./versus.module.css";

/**
 * Versus game over, in the duel frame: who won, with the hearts left, rounds
 * won by each player, and the NEXT line with the settings the rematch plays
 * (PLAYER 1 may CHANGE them while both players are in).
 */
export function VersusOver({
  snapshot,
  seat,
  pack,
  onChange,
}: {
  snapshot: RoomSnapshot;
  seat: Seat;
  pack: LanguagePack;
  onChange: (settings: RoomChoice) => Promise<void>;
}) {
  const t = useTranslations();

  const rival = otherSeat(seat);
  const won = snapshot.winner === seat;
  const left = snapshot.hearts[seat];
  const rounds = roundsWon(snapshot);
  const target = pack.meta.target;
  const phrase = won
    ? (pack.feedback.stageClear ?? pack.feedback.correct)
    : pack.feedback.gameOver;

  return (
    <div className={`${styles.gameOver} ${v.over}`} role="status">
      <div className={v.overSummary}>
        <span className={`${v.overTag} ${won ? v.overTagWin : v.overTagLose}`}>
          {won && snapshot.forfeit
            ? t("versus.rivalLeftTag")
            : won
              ? left === 1
                ? t("versus.oneHeartLeft")
                : t("versus.heartsLeft", { n: left })
              : t("versus.rivalWins", {
                  rival: seatName(snapshot, rival, t),
                })}
        </span>
        <span className={v.overTitle}>
          {won ? t("versus.youWin") : t("versus.youLose")}
        </span>
        {phrase && (
          <span
            className={styles.bannerPhrase}
            lang={target.code}
            dir={target.dir}
          >
            {phrase}
          </span>
        )}
      </div>
      <div className={v.roundsWon}>
        <span className={v.roundsHeading}>{t("versus.roundsWon")}</span>
        <span className={v.roundsRow}>
          <span className={v.roundsYou}>{t("you")}</span>
          <span className={v.roundsCount}>{rounds[seat]}</span>
        </span>
        <span className={v.roundsRow}>
          <span className={v.roundsRival}>{seatName(snapshot, rival, t)}</span>
          <span className={v.roundsCount}>{rounds[rival]}</span>
        </span>
      </div>
      <RoomSettingsLine
        settings={snapshot}
        pack={pack}
        content={pack}
        label={t("versus.next")}
        onChange={
          mayChangeSettings({
            seat,
            joined: true,
            won: matchEnded(snapshot),
            left: snapshot.left,
          })
            ? onChange
            : undefined
        }
      />
    </div>
  );
}
