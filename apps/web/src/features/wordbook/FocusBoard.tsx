"use client";

import type { FocusToday } from "@fluency-arcade/core/features/wordbook/wordbook";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useId } from "react";

import { type DueNow, DuePractice } from "./DuePractice";
import { TroubleWords } from "./TroubleWords";

import b from "./boards.module.css";
import w from "./wordbook.module.css";

/**
 * FOCUS TODAY (round 56, option F, boards Wb56FDesk and Wb56FPhone): one
 * wide PRACTISE N DUE over the DUE items, then the trouble words. A new
 * account, with nothing answered: a line and PLAY.
 */
export function FocusBoard({
  today,
  due,
}: {
  /** Null for a new account. */
  today: FocusToday | null;
  /** The DUE items the search and filters match; null while they load. */
  due: DueNow | null;
}) {
  const t = useTranslations();
  const id = useId();

  return (
    <section aria-labelledby={id} className={`${b.board} ${b.focus}`}>
      <div className={b.boardHead}>
        <h2 id={id} className={b.title}>
          {t("wordbook.focus.title")}
        </h2>
      </div>
      {today ? (
        <>
          <DuePractice due={due} answerMs={today.answerMs} />
          <TroubleWords trouble={today.trouble} />
        </>
      ) : (
        <>
          <p className={b.text}>{t("wordbook.focus.nothing")}</p>
          <Link href="/play" className={`${w.gold} ${b.action}`}>
            {t("wordbook.play")}
          </Link>
        </>
      )}
    </section>
  );
}
