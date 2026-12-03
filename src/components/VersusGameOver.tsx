"use client";

import {
  otherSeat,
  type RoomSnapshot,
  roundsWon,
  type Seat,
} from "@/game/versus";
import { fill, strings } from "@/i18n/strings";
import type { PackShell } from "@/packs/types";

import { seatName } from "./seatName";

import styles from "./game.module.css";
import v from "./versus.module.css";

/** Versus game over, in the duel frame: who won, with the hearts left, and rounds won by each player. */
export function VersusOver({
  snapshot,
  seat,
  pack,
}: {
  snapshot: RoomSnapshot;
  seat: Seat;
  pack: PackShell;
}) {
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
            ? strings.versus.rivalLeftTag
            : won
              ? left === 1
                ? strings.versus.oneHeartLeft
                : fill(strings.versus.heartsLeft, { n: left })
              : fill(strings.versus.rivalWins, {
                  rival: seatName(snapshot, rival),
                })}
        </span>
        <span className={v.overTitle}>
          {won ? strings.versus.youWin : strings.versus.youLose}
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
        <span className={v.roundsHeading}>{strings.versus.roundsWon}</span>
        <span className={v.roundsRow}>
          <span className={v.roundsYou}>{strings.you}</span>
          <span className={v.roundsCount}>{rounds[seat]}</span>
        </span>
        <span className={v.roundsRow}>
          <span className={v.roundsRival}>{seatName(snapshot, rival)}</span>
          <span className={v.roundsCount}>{rounds[rival]}</span>
        </span>
      </div>
    </div>
  );
}
