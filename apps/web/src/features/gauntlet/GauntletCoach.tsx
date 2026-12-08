"use client";

import { missedMost } from "@fluency-arcade/core/features/gauntlet/gauntlet";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import { modeName } from "@fluency-arcade/core/game/modeName";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";

import { INTERFACE_DIR } from "@/i18n/interfaceLang";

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
  const t = useTranslations();
  const lang = useLocale();

  const wordbookHref = useWordbookHref(packId);
  const game = missedMost(state.rounds);
  const misses = state.rounds.filter(
    (r) => r.game === game && r.reason !== "correct",
  ).length;
  const run = state.startedAt;
  const line: CoachLine<object> | null = !signedIn
    ? { tip: { kind: "guest", run }, pose: "wave", text: [t("coach.guest")] }
    : game
      ? {
          tip: { kind: "gauntlet", run },
          pose: "shrug",
          text: [
            {
              text: modeName(t, game),
              lang,
              dir: INTERFACE_DIR,
            },
            " ",
            misses >= state.maxHearts
              ? t("gauntlet.tipEnded")
              : t("gauntlet.tipBroke", {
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
            {t("wordbook.gameOverLink")}
          </Link>
        ) : (
          onOpenSignIn && (
            <Button variant="primary" onClick={onOpenSignIn}>
              {t("coach.signIn")}
            </Button>
          )
        )
      }
      className={`${c.over} ${c.strip}`}
    />
  );
}
