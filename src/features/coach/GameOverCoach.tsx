"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { withNote, withWord, WORD_SLOT } from "@/features/coach/coachTip";
import { type GameOverTip, gameOverTip } from "@/features/coach/gameOverTip";
import { useMissTotals } from "@/features/coach/useMissTotals";
import { useWordNote } from "@/features/coach/useWordNote";
import type { DailyLoad } from "@/features/daily/useDailyStatus";
import { langText } from "@/game/types";
import type { Translator } from "@/i18n/translator";
import { findItem } from "@/packs";
import type { LanguagePack } from "@/packs/types";

import { BookIcon } from "../../components/icons/BookIcon";
import { Button } from "../../components/ui/Button";
import { useWordbookHref } from "../wordbook/useWordbookHref";
import { CoachBubble, type CoachLine } from "./CoachBubble";

import a from "../account/account.module.css";
import c from "./coach.module.css";

/**
 * What Stik says for a game over tip; `game` makes each game's tip play in,
 * and `note` is the word note of the word it names (null for none).
 */
function lineFor(
  tip: GameOverTip,
  pack: LanguagePack,
  game: number,
  note: string | null,
  t: Translator,
): CoachLine<GameOverTip & { game: number }> {
  const said = (pose: CoachLine["pose"], text: CoachLine["text"]) => ({
    tip: { ...tip, game },
    pose,
    text,
  });

  switch (tip.kind) {
    case "best":
      return said("cheer", [
        tip.run > 1
          ? t("coach.overBest", { n: tip.run })
          : t("coach.overBestShort"),
      ]);
    case "daily":
      return said("cheer", [
        t("coach.overDaily", {
          right: tip.right,
          total: tip.total,
          n: tip.streak,
        }),
      ]);
    case "missedAgain":
    case "missed":

    case "guestMissed": {
      const item = findItem(pack, tip.itemId);
      const copy = {
        missedAgain: t("coach.overMissedAgain", WORD_SLOT),
        missed: t("coach.overMissed", WORD_SLOT),
        guestMissed: t("coach.overGuestMissed", WORD_SLOT),
      }[tip.kind];

      // Item ids never go away (ADR 0007); if one did, Stik says the general tip.
      if (!item) {
        return lineFor(
          { kind: tip.kind === "guestMissed" ? "guest" : "general" },
          pack,
          game,
          null,
          t,
        );
      }

      return said(
        "shrug",
        withNote(withWord(copy, langText(pack.meta.target, item.target)), note),
      );
    }

    case "general":
      return said("idle", [t("coach.overGeneral")]);
    case "guest":
      return said("wave", [t("coach.guest")]);
  }
}

/** The game just played, as Stik's tip reads it: a duel, a Gauntlet run or a Typing race run. */
export interface CoachGame {
  /** Tells games apart, so each game's tip plays in: when it started. */
  startedAt: number;
  /** Each round played, in order: the item it asked and whether it was right. */
  rounds: { itemId: string; right: boolean }[];
  newBest: boolean;
  /** A daily challenge that asked all of its items: how many it asked. Null for any other game. */
  dailyDone: number | null;
}

/**
 * Stik's coach row at game over (round 33, option A): one tip about the game
 * just played, under the result. A tip about a word opens the Wordbook, a
 * guest's asks to sign in, and a good game's has no button.
 */
export function GameOverCoach({
  game: played,
  pack,
  settled,
  signedIn,
  daily,
  onOpenSignIn,
}: {
  game: CoachGame;
  pack: LanguagePack;
  /** The game is in word history, so the account's totals include it. */
  settled: boolean;
  /** Null while the session loads. */
  signedIn: boolean | null;
  /** A daily challenge's status, undefined while it loads; null for any other duel, where it doesn't apply. */
  daily: DailyLoad | null | undefined;
  /** Opens the sign-in dialog; absent where guests never play (the daily challenge). */
  onOpenSignIn?: () => void;
}) {
  const t = useTranslations();

  const game = played.startedAt;
  const { rounds, newBest, dailyDone } = played;
  const totals = useMissTotals(
    pack.meta.id,
    rounds.filter((r) => !r.right).map((r) => r.itemId),
    game,
    signedIn,
    settled,
  );
  const counted =
    daily?.status?.doneToday && dailyDone != null
      ? { total: dailyDone, streak: daily.status.streak }
      : null;
  const tip =
    totals === undefined || daily === undefined
      ? null
      : gameOverTip({ rounds, newBest, daily: counted }, totals);
  const note = useWordNote(
    pack.meta.id,
    tip && "itemId" in tip ? tip.itemId : null,
  );
  const line =
    tip && note !== undefined ? lineFor(tip, pack, game, note, t) : null;
  const wordbookHref = useWordbookHref(pack.meta.id);
  // A good game's tip has no button, so its row is shorter on a phone. Known
  // before the tip loads (an account's new best or finished daily), so the
  // reserved box keeps its height when the tip arrives.
  const quiet = tip
    ? tip.kind === "best" || tip.kind === "daily"
    : signedIn === true && (newBest || dailyDone != null);

  return (
    <CoachBubble
      line={line}
      action={line && actionFor(line.tip, wordbookHref, t, onOpenSignIn)}
      className={`${c.over} ${quiet ? c.overQuiet : ""}`}
    />
  );
}

/** The tip's one button: OPEN WORDBOOK for an account, SIGN IN for a guest, none after a good game. */
function actionFor(
  tip: GameOverTip,
  wordbookHref: string,
  t: Translator,
  onOpenSignIn?: () => void,
): ReactNode {
  switch (tip.kind) {
    case "missedAgain":
    case "missed":
    case "general":
      return (
        <Link href={wordbookHref} className={a.wordbookButton}>
          <BookIcon className={a.wordbookIcon} />
          {t("wordbook.gameOverLink")}
        </Link>
      );
    case "guestMissed":
    case "guest":
      return (
        onOpenSignIn && (
          <Button variant="primary" onClick={onOpenSignIn}>
            {t("coach.signIn")}
          </Button>
        )
      );
    case "best":
    case "daily":
      return null;
  }
}
