"use client";

import Link from "next/link";

import type { DuelState } from "@/game/duel";
import { missedMost } from "@/game/gauntlet";
import { fill, strings, UI_LANG } from "@/i18n/strings";

import { BookIcon } from "./BookIcon";
import { CoachBubble, type CoachLine } from "./CoachBubble";
import { Button } from "./ui/Button";
import { useWordbookHref } from "./wordbook/useWordbookHref";

import a from "./account.module.css";
import c from "./coach.module.css";

/**
 * Stik's coach row at a Gauntlet game over: for an account, a tip naming the
 * game missed most this run, with OPEN WORDBOOK; for a guest, the usual
 * sign-in nudge (ADR 0008).
 */
export function GauntletCoach({
  state,
  packId,
  signedIn,
  onOpenSignIn,
}: {
  state: DuelState;
  packId: string;
  signedIn: boolean;
  onOpenSignIn?: () => void;
}) {
  const wordbookHref = useWordbookHref(packId);
  const game = missedMost(state.rounds);
  const misses = state.rounds.filter(
    (r) => r.game === game && r.reason !== "correct",
  ).length;
  const run = state.startedAt;
  const line: CoachLine<object> | null = !signedIn
    ? { tip: { kind: "guest", run }, pose: "wave", text: [strings.coach.guest] }
    : game
      ? {
          tip: { kind: "gauntlet", run },
          pose: "shrug",
          text: [
            { text: strings.modes[game] ?? game, lang: UI_LANG, dir: "ltr" },
            " ",
            misses >= state.maxHearts
              ? strings.gauntlet.tipEnded
              : fill(strings.gauntlet.tipBroke, {
                  n: misses,
                  max: state.maxHearts,
                }),
          ],
        }
      : null;

  return (
    <CoachBubble
      line={line}
      action={
        signedIn ? (
          <Link href={wordbookHref} className={a.wordbookButton}>
            <BookIcon className={a.wordbookIcon} />
            {strings.wordbook.gameOverLink}
          </Link>
        ) : (
          onOpenSignIn && (
            <Button variant="primary" onClick={onOpenSignIn}>
              {strings.coach.signIn}
            </Button>
          )
        )
      }
      className={c.over}
    />
  );
}
