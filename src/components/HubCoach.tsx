"use client";

import Link from "next/link";
import { useLayoutEffect, useState } from "react";

import { strings } from "@/i18n/strings";
import type { CoachTip } from "@/lib/coachTip";
import { showMinigame } from "@/lib/minigameLink";
import { useSoloSettings } from "@/lib/soloSettings";
import type { LanguagePack } from "@/packs/types";

import { CoachBubble } from "./CoachBubble";
import { lineFor } from "./hubCoachLine";
import { PracticeChooser } from "./PracticeChooser";
import { Button, buttonClass } from "./ui/Button";

const s = strings.coach;

/**
 * The hub's coach strip (round 33, option A), between the top bar and the
 * cards: one tip from the player's stats and the button into what it
 * suggests.
 */
export function HubCoach({
  content,
  tip,
  userId,
  onOpenSignIn,
}: {
  content: LanguagePack | null;
  /** Read with the page, from the account's stats (or the guest tip). */
  tip: CoachTip;
  /** Null for a guest. */
  userId: string | null;
  onOpenSignIn: () => void;
}) {
  const [practising, setPractising] = useState(false);
  const { setDirection } = useSoloSettings();

  // The hub is kept (hidden) while the practice duel it opened plays: come
  // back to it with the chooser closed.
  useLayoutEffect(() => () => setPractising(false), []);
  const line = lineFor(tip, content);
  const link = (href: string, label: string, onClick?: () => void) => (
    <Link
      href={href}
      className={buttonClass(undefined, "primary")}
      onClick={onClick}
    >
      {label}
    </Link>
  );
  const shown = line?.tip;
  let action = null;

  switch (shown?.kind) {
    case "guest":
      action = (
        <Button variant="primary" onClick={onOpenSignIn}>
          {s.signIn}
        </Button>
      );
      break;
    case "missed":
      action = (
        <Button
          variant="primary"
          aria-haspopup="dialog"
          onClick={() => setPractising(true)}
        >
          {strings.practice.button}
        </Button>
      );
      break;
    case "streak":
      action = link("/daily", s.playDaily);
      break;
    case "untried":
      action = link("/play", s.tryIt, () => showMinigame(shown.minigameId));
      break;
    // Word Strike with the weaker direction chosen, as the player's own setting.
    case "direction":
      action = link("/play", s.play, () => {
        setDirection(shown.weaker);
        showMinigame("word-strike");
      });
      break;
    // A celebration: nothing to press.
    case "gotDown":
    case undefined:
      break;
    case "welcome":
    case "slow":
    case "best":
    case "nudge":
      action = link("/play", s.play);
      break;
  }

  return (
    <>
      <CoachBubble line={line} action={action} />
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
