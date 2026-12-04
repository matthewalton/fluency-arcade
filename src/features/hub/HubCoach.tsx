"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { type ReactNode, useLayoutEffect, useState } from "react";

import type { CoachTip } from "@/features/coach/coachTip";
import { showMinigame } from "@/features/single-player/minigameLink";
import { useSoloSettings } from "@/features/single-player/soloSettings";
import type { Direction } from "@/game/types";
import type { Translator } from "@/i18n/translator";
import type { LanguagePack, PackShell } from "@/packs/types";

import { Button, buttonClass } from "../../components/ui/Button";
import { CoachBubble } from "../coach/CoachBubble";
import { PracticeChooser } from "../study/PracticeChooser";
import { lineFor, reserveFor } from "./hubCoachLine";

import c from "../coach/coach.module.css";

/** A tip's button that goes to another screen. */
const link = (href: string, label: string, onClick?: () => void) => (
  <Link
    href={href}
    className={buttonClass(undefined, "primary")}
    onClick={onClick}
  >
    {label}
  </Link>
);

/** The tip's button into what it suggests; none for a celebration. */
function tipAction(
  tip: CoachTip | undefined,
  t: Translator,
  on: {
    signIn: () => void;
    practise: () => void;
    direction: (d: Direction) => void;
  },
): ReactNode {
  switch (tip?.kind) {
    case "guest":
      return (
        <Button variant="primary" onClick={on.signIn}>
          {t("coach.signIn")}
        </Button>
      );
    case "missed":
      return (
        <Button variant="primary" aria-haspopup="dialog" onClick={on.practise}>
          {t("practice.button")}
        </Button>
      );
    case "streak":
      return link("/daily", t("coach.playDaily"));
    case "untried":
      return link("/play", t("coach.tryIt"), () =>
        showMinigame(tip.minigameId),
      );
    // Word Strike with the weaker direction chosen, as the player's own setting.
    case "direction":
      return link("/play", t("coach.play"), () => {
        on.direction(tip.weaker);
        showMinigame("word-strike");
      });
    // A celebration: nothing to press.
    case "gotDown":
    case undefined:
      return null;
    case "welcome":
    case "slow":
    case "best":
    case "nudge":
      return link("/play", t("coach.play"));
  }
}

/**
 * The hub's coach strip (round 33, option A), between the top bar and the
 * cards: one tip from the player's stats and the button into what it
 * suggests. On a phone or tablet it is one strip with Stik inside (round 40,
 * option A).
 */
export function HubCoach({
  shell,
  content,
  tip,
  userId,
  onOpenSignIn,
}: {
  shell: PackShell;
  content: LanguagePack | null;
  /** Read with the page, from the account's stats (or the guest tip). */
  tip: CoachTip;
  /** Null for a guest. */
  userId: string | null;
  onOpenSignIn: () => void;
}) {
  const t = useTranslations();

  const [practising, setPractising] = useState(false);
  const { setDirection } = useSoloSettings();

  // The hub is kept (hidden) while the practice duel it opened plays: come
  // back to it with the chooser closed.
  useLayoutEffect(() => () => setPractising(false), []);
  const line = lineFor(tip, content, t);
  // A word tip waits for the pack's words; until then its strip and button
  // are laid out unseen with a stand-in word, so nothing moves when it comes.
  const shown = line ?? reserveFor(tip, shell, t);
  const action = tipAction(shown?.tip, t, {
    signIn: onOpenSignIn,
    practise: () => setPractising(true),
    direction: setDirection,
  });

  return (
    <>
      <CoachBubble
        line={line}
        reserve={shown}
        action={action}
        className={c.strip}
      />
      {practising && content && userId && (
        <PracticeChooser
          pack={content}
          userId={userId}
          onClose={() => setPractising(false)}
        />
      )}
    </>
  );
}
