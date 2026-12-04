"use client";

import { useTranslations } from "next-intl";

import { RACE } from "@/config/game";
import { RaceReview } from "@/game/minigames/typing-race/RaceReview";
import type { RacePiece } from "@/game/minigames/typing-race/raceText";
import type { LanguagePack } from "@/packs/types";

import { RoomSettingsLine } from "./RoomSettings";
import { seatName } from "./seatName";
import {
  matchEnded,
  mayChangeSettings,
  otherSeat,
  type RacePlay,
  type RoomSnapshot,
  type Seat,
} from "./versus";
import { raceMissesOf, type RaceProgress } from "./versusRace";
import type { RoomChoice } from "./versusRounds";

import game from "../duel/game.module.css";
import go from "../duel/gameOver.module.css";
import v from "./versus.module.css";
import vr from "./versusRace.module.css";

/** One player's line at game over: YOU or the rival's name, in the seat's colour. */
interface Player {
  seat: Seat;
  name: string;
  className: string;
}

const NO_PROGRESS = { finished: 0, right: 0 };

/**
 * The versus race's game over (board TrVsOverDesk): who won (or DRAW) with
 * both words-right counts, each player's words, WPM and accuracy, the NEXT
 * line with the settings the rematch plays (PLAYER 1 may CHANGE them), and
 * each player's mistyped words in a column of their own.
 */
export function VersusRaceOver({
  snapshot,
  seat,
  pack,
  pieces,
  race,
  onChange,
}: {
  snapshot: RoomSnapshot;
  seat: Seat;
  pack: LanguagePack;
  pieces: RacePiece[];
  race: RacePlay | undefined;
  onChange: (settings: RoomChoice) => Promise<void>;
}) {
  const t = useTranslations();
  const rival = otherSeat(seat);
  const rivalName = seatName(snapshot, rival, t);
  const players: Player[] = [
    { seat, name: t("you"), className: vr.youName },
    { seat: rival, name: rivalName, className: vr.rivalName },
  ];
  const progress = (s: Seat) => race?.progress[s] ?? NO_PROGRESS;
  const won = snapshot.winner === seat;
  const tag = snapshot.draw ? "" : won ? v.overTagWin : v.overTagLose;

  return (
    <div className={`${go.panel} ${vr.over}`} role="status">
      <div className={vr.overColumn}>
        <div className={vr.overHead}>
          <span className={v.overTitle}>
            {snapshot.draw
              ? t("race.draw")
              : won
                ? t("versus.youWin")
                : t("versus.youLose")}
          </span>
          <span className={`${vr.overTag} ${tag}`}>
            {won && snapshot.forfeit
              ? t("versus.rivalLeftTag")
              : t("race.score", {
                  mine: progress(seat).right,
                  theirs: progress(rival).right,
                })}
          </span>
        </div>
        <ResultTable players={players} progress={progress} />
        <div className={vr.next}>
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
        <div className={vr.reviews}>
          {players.map((player) => (
            <PlayerMisses
              key={player.seat}
              player={player}
              pack={pack}
              pieces={pieces}
              typed={race?.typed?.[player.seat] ?? []}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Each player's words right, WPM and accuracy. WPM counts whole words right
 * over the one-minute run, as solo scores it; accuracy is right of finished.
 */
function ResultTable({
  players,
  progress,
}: {
  players: Player[];
  progress: (seat: Seat) => RaceProgress;
}) {
  const t = useTranslations();

  return (
    <table className={vr.table}>
      <thead>
        <tr>
          <th scope="col">
            <span className={game.srOnly}>{t("race.player")}</span>
          </th>
          <th scope="col">{t("race.wordsRight")}</th>
          <th scope="col">{t("race.wpm")}</th>
          <th scope="col">{t("race.accuracyHeading")}</th>
        </tr>
      </thead>
      <tbody>
        {players.map((player) => {
          const { right, finished } = progress(player.seat);
          const accuracy = finished
            ? Math.round((right / finished) * 100)
            : 100;

          return (
            <tr key={player.seat}>
              <th scope="row" className={player.className}>
                {player.name}
              </th>
              <td className={vr.words}>{right}</td>
              <td>{Math.round((right * 60_000) / RACE.runMs)}</td>
              <td>{t("race.accuracy", { n: accuracy })}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** One player's mistyped words, under TO REVIEW and their name. */
function PlayerMisses({
  player,
  pack,
  pieces,
  typed,
}: {
  player: Player;
  pack: LanguagePack;
  pieces: RacePiece[];
  typed: readonly string[];
}) {
  const t = useTranslations();
  const misses = raceMissesOf(pieces, typed);
  const heading = `${t("toReview")} · ${player.name}`;

  return misses.length > 0 ? (
    <RaceReview
      misses={misses}
      pack={pack}
      heading={heading}
      headingId={`race-review-${player.seat}`}
      listClassName={vr.reviewList}
    />
  ) : (
    <div className={go.review}>
      <span className={go.heading}>{heading}</span>
      <span className={vr.noMisses}>{t("race.noMisses")}</span>
    </div>
  );
}
