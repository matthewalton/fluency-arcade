import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

import { Button, buttonClass } from "../../components/ui/Button";
import type { ArenaView } from "./arena";

import styles from "../duel/game.module.css";
import v from "../versus/versus.module.css";
import a from "./arena.module.css";

/**
 * The answer bar at Arena game over: FIND ANOTHER (a new search) and
 * REMATCH, which starts once both players press it; whose press it waits
 * for shows beside them. A rival who left can't rematch.
 */
export function ArenaOverBar({
  view,
  rivalName,
  rematch,
}: {
  view: ArenaView;
  rivalName: string;
  rematch: () => Promise<void>;
}) {
  const t = useTranslations();
  const [sending, setSending] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const findRef = useRef<HTMLAnchorElement>(null);
  const rivalGone = view.over?.reason === "left";
  const asked = view.rematch.you;

  // Game over's next action takes focus: REMATCH, or FIND ANOTHER when the rival has gone.
  useEffect(() => {
    (rivalGone ? findRef.current : buttonRef.current)?.focus();
  }, [rivalGone]);

  const press = async () => {
    setSending(true);

    // A catch, not `finally`: the React Compiler can't compile `finally`.
    try {
      await rematch();
    } catch {
      // `rematch` reads the match again itself on a failed send; this only frees the button.
    }

    setSending(false);
  };

  const note = asked
    ? t("arena.rematchWaiting", { rival: rivalName })
    : view.rematch.rival
      ? t("arena.rivalWantsRematch", { rival: rivalName })
      : t("arena.rematchNote");

  return (
    <div className={`${v.overBar} ${a.overBar}`}>
      <span
        className={asked || view.rematch.rival ? v.overAsk : v.overNote}
        role="status"
      >
        {rivalGone ? null : note}
      </span>
      <Link
        ref={findRef}
        href="/arena"
        className={buttonClass(a.secondButton, "outlined")}
      >
        {t("arena.findAnother")}
      </Link>
      {!rivalGone && (
        <Button
          ref={buttonRef}
          variant="primary"
          className={`${styles.goldButton} ${v.rematchButton}`}
          onClick={() => void press()}
          disabled={asked || sending}
          aria-pressed={asked}
        >
          {t("arena.rematch")}
        </Button>
      )}
    </div>
  );
}
