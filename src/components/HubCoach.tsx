"use client";

import Link from "next/link";
import { useLayoutEffect, useState } from "react";

import { langText } from "@/game/types";
import { fill, strings } from "@/i18n/strings";
import type { CoachTip } from "@/lib/coachTip";
import type { Account } from "@/lib/useAccount";
import { useHubTip } from "@/lib/useHubTip";
import { findItem } from "@/packs";
import type { LanguagePack } from "@/packs/types";

import { CoachBubble, type CoachLine } from "./CoachBubble";
import { PracticeChooser } from "./PracticeMissed";
import { Button, buttonClass } from "./ui/Button";

const s = strings.coach;

/**
 * What Stik says for a hub tip. Null while the tip names a pack word and the
 * pack's words haven't loaded.
 */
function lineFor(tip: CoachTip, pack: LanguagePack | null): CoachLine | null {
  switch (tip.kind) {
    case "guest":
      return { tip, pose: "wave", text: [s.guest] };
    case "welcome":
      return { tip, pose: "wave", text: [s.welcome] };

    case "missed": {
      if (!pack) {
        return null;
      }

      const item = findItem(pack, tip.itemId);
      const [before = "", after = ""] = fill(
        tip.count === 1 ? s.missedOnce : s.missed,
        { n: tip.count },
      ).split("{word}");

      // Item ids never go away (ADR 0007); if one did, Stik nudges instead.
      return item
        ? {
            tip,
            pose: "shrug",
            text: [before, langText(pack.meta.target, item.target), after],
          }
        : lineFor({ kind: "nudge" }, pack);
    }

    case "streak":
      return {
        tip,
        pose: "cheer",
        text: [tip.days === 1 ? s.streakOne : fill(s.streak, { n: tip.days })],
      };
    case "best":
      return {
        tip,
        pose: "cheer",
        text: [
          fill(s.best, {
            game: strings.modes[tip.minigameId] ?? tip.minigameId,
            n: tip.score,
          }),
        ],
      };
    case "nudge":
      return { tip, pose: "idle", text: [s.nudge] };
  }
}

/**
 * The hub's coach strip (round 33, option A), between the top bar and the
 * cards: one tip from the player's stats and the button into what it
 * suggests.
 */
export function HubCoach({
  content,
  packId,
  account,
  onOpenSignIn,
}: {
  content: LanguagePack | null;
  packId: string;
  account: Account;
  onOpenSignIn: () => void;
}) {
  const tip = useHubTip(account, packId);
  const [practising, setPractising] = useState(false);

  // The hub is kept (hidden) while the practice duel it opened plays: come
  // back to it with the chooser closed.
  useLayoutEffect(() => () => setPractising(false), []);
  const line = tip && lineFor(tip, content);
  const link = (href: string, label: string) => (
    <Link href={href} className={buttonClass(undefined, "primary")}>
      {label}
    </Link>
  );
  let action = null;

  switch (line?.tip.kind) {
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
    case "welcome":
    case "best":
    case "nudge":
      action = link("/play", s.play);
      break;
    case undefined:
      break;
  }

  return (
    <>
      <CoachBubble line={line} action={action} />
      {practising && content && account.user && (
        <PracticeChooser
          pack={content}
          userId={account.user.id}
          onClose={() => setPractising(false)}
        />
      )}
    </>
  );
}
