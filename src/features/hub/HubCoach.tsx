"use client";

import Link from "next/link";
import { useLayoutEffect, useState } from "react";

import type { CoachTip } from "@/features/coach/coachTip";
import { showMinigame } from "@/features/single-player/minigameLink";
import { useSoloSettings } from "@/features/single-player/soloSettings";
import { strings } from "@/i18n/strings";
import type { LanguagePack, PackShell } from "@/packs/types";

import { Button, buttonClass } from "../../components/ui/Button";
import { CoachBubble } from "../coach/CoachBubble";
import { PracticeChooser } from "../study/PracticeChooser";
import { lineFor, reserveFor } from "./hubCoachLine";

import c from "../coach/coach.module.css";

const s = strings.coach;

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
  const [practising, setPractising] = useState(false);
  const { setDirection } = useSoloSettings();

  // The hub is kept (hidden) while the practice duel it opened plays: come
  // back to it with the chooser closed.
  useLayoutEffect(() => () => setPractising(false), []);
  const line = lineFor(tip, content);
  // A word tip waits for the pack's words; until then its strip and button
  // are laid out unseen with a stand-in word, so nothing moves when it comes.
  const shown = line ?? reserveFor(tip, shell);
  const shownTip = shown?.tip;
  let action = null;

  switch (shownTip?.kind) {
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
      action = link("/play", s.tryIt, () => showMinigame(shownTip.minigameId));
      break;
    // Word Strike with the weaker direction chosen, as the player's own setting.
    case "direction":
      action = link("/play", s.play, () => {
        setDirection(shownTip.weaker);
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
