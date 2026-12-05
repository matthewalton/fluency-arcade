"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";

import { type BotId, BOTS } from "@/config/game";
import type { DuelState } from "@/game/duel";
import type { LanguagePack } from "@/packs/types";

import { Button, buttonClass } from "../../components/ui/Button";
import { BotFace } from "./BotFace";

import styles from "../duel/game.module.css";
import v from "../versus/versus.module.css";
import b from "./bot.module.css";

/**
 * Bot game over, in the duel frame: the versus panel (who won, with the
 * hearts left, and rounds won by each side) with the bot's face, name and
 * its line for the win or the loss in place of the other player's.
 */
export function BotGameOver({
  state,
  bot,
  pack,
}: {
  state: DuelState;
  bot: BotId;
  pack: LanguagePack;
}) {
  const t = useTranslations();

  const { name } = BOTS[bot];
  const { hearts, maxHearts } = state;
  const won = hearts.rival === 0;
  const target = pack.meta.target;
  const phrase = won
    ? (pack.feedback.stageClear ?? pack.feedback.correct)
    : pack.feedback.gameOver;

  return (
    <div className={`${styles.gameOver} ${v.over}`} role="status">
      <div className={v.overSummary}>
        <span className={`${v.overTag} ${won ? v.overTagWin : v.overTagLose}`}>
          {won
            ? hearts.you === 1
              ? t("versus.oneHeartLeft")
              : t("versus.heartsLeft", { n: hearts.you })
            : t("versus.rivalWins", { rival: name })}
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
        <span className={b.overBot}>
          <BotFace
            bot={bot}
            expression={won ? "out" : "pleased"}
            className={b.overFace}
          />
          <span className={b.overLine}>
            {t(won ? `bots.loses.${bot}` : `bots.wins.${bot}`)}
          </span>
        </span>
        <span className={v.roundsHeading}>{t("versus.roundsWon")}</span>
        <span className={v.roundsRow}>
          <span className={v.roundsYou}>{t("you")}</span>
          <span className={v.roundsCount}>{maxHearts - hearts.rival}</span>
        </span>
        <span className={v.roundsRow}>
          <span className={v.roundsRival}>{name}</span>
          <span className={v.roundsCount}>{maxHearts - hearts.you}</span>
        </span>
      </div>
    </div>
  );
}

/** The bar at bot game over: BACK to the Versus area, and PLAY AGAIN against the same bot (focused, so Enter plays again). */
export function BotOverBar({ playAgain }: { playAgain: () => void }) {
  const t = useTranslations();

  const again = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    again.current?.focus();
  }, []);

  return (
    <div className={v.overBar}>
      <Link
        href="/versus"
        className={buttonClass(`${v.overBack} ${b.overBack}`, "outlined")}
      >
        {t("bots.back")}
      </Link>
      <Button
        ref={again}
        variant="primary"
        className={`${styles.goldButton} ${v.rematchButton}`}
        onClick={playAgain}
      >
        {t("bots.playAgain")}
      </Button>
    </div>
  );
}
