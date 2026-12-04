"use client";

import Link from "next/link";

import { missedMost } from "@/features/gauntlet/gauntlet";
import type { DuelState } from "@/game/duel";
import { fill } from "@/i18n/fill";
import { interfaceDir } from "@/i18n/interfaceLang";
import { useInterfaceLang, useStrings } from "@/i18n/StringsProvider";

import { BookIcon } from "../../components/icons/BookIcon";
import { Button } from "../../components/ui/Button";
import { CoachBubble, type CoachLine } from "../coach/CoachBubble";
import { useWordbookHref } from "../wordbook/useWordbookHref";

import a from "../account/account.module.css";
import c from "../coach/coach.module.css";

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
  const strings = useStrings();
  const lang = useInterfaceLang();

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
            {
              text: strings.modes[game] ?? game,
              lang,
              dir: interfaceDir(lang),
            },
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
