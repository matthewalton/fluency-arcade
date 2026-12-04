"use client";

import {
  mayChangeSettings,
  otherSeat,
  type RoomSnapshot,
  roundsWon,
  type Seat,
} from "@/features/versus/versus";
import type { RoomChoice } from "@/features/versus/versusRounds";
import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";
import type { LanguagePack } from "@/packs/types";

import { RoomSettingsLine } from "./RoomSettings";
import { seatName } from "./seatName";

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
  const strings = useStrings();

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
                  rival: seatName(snapshot, rival, strings),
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
          <span className={v.roundsRival}>
            {seatName(snapshot, rival, strings)}
          </span>
          <span className={v.roundsCount}>{rounds[rival]}</span>
        </span>
      </div>
      <RoomSettingsLine
        settings={snapshot}
        pack={pack}
        content={pack}
        label={strings.versus.next}
        onChange={
          mayChangeSettings({
            seat,
            joined: true,
            won: snapshot.winner != null,
            left: snapshot.left,
          })
            ? onChange
            : undefined
        }
      />
    </div>
  );
}
