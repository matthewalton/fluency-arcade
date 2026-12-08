"use client";

import { PRACTICE_MIN_MISSED } from "@fluency-arcade/core/config/game";
import {
  focusKindName,
  focusPractice,
} from "@fluency-arcade/core/features/wordbook/focusKindName";
import type { WordbookBoards } from "@fluency-arcade/core/features/wordbook/wordbook";
import { targetText } from "@fluency-arcade/core/game/types";
import { findItem } from "@fluency-arcade/core/packs/index";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { type ReactNode, useId } from "react";

import { startPractice } from "@/features/study/practiceLink";

import { LangSpan } from "../../components/LangSpan";
import { Button } from "../../components/ui/Button";
import { LabelMeter } from "./GroupHead";
import { useBook } from "./useBook";
import { playIcon } from "./WordbookIcons";

import b from "./boards.module.css";
import w from "./wordbook.module.css";

/**
 * FOCUS TODAY (board Wb52Focus, box): the focus items with their label
 * meters, the weak spot when there is one, and PRACTISE, which starts a
 * practice duel over exactly those items in their way. It needs
 * `PRACTICE_MIN_MISSED` items; with fewer it stays, disabled, its name
 * saying why. Its header counts the items and how many are DUE now (#603).
 * With nothing DUE or LEARNING: a line and PLAY.
 */
export function FocusBoard({
  focus,
  weak,
  due,
}: Pick<WordbookBoards, "focus" | "weak"> & {
  /** Items DUE now, following the search and filters; null while they load. */
  due: number | null;
}) {
  const t = useTranslations();
  const { pack } = useBook();

  if (!focus) {
    return (
      <FocusFrame>
        <p className={b.text}>{t("wordbook.focus.nothing")}</p>
        <Link href="/play" className={`${w.gold} ${b.action}`}>
          {t("wordbook.play")}
        </Link>
      </FocusFrame>
    );
  }

  const ids = focus.items.map((i) => i.itemId);
  const n = ids.length;

  return (
    <FocusFrame count={t("wordbook.focus.count", { n })} due={due}>
      <ul className={b.chips} aria-label={t("wordbook.focus.itemsLabel")}>
        {focus.items.map(({ itemId, label }) => {
          const item = findItem(pack, itemId);

          return (
            item && (
              <li key={itemId} className={b.chip}>
                <span role="img" aria-label={t(`wordbook.labels.${label}`)}>
                  <LabelMeter label={label} />
                </span>
                <LangSpan
                  t={targetText(pack.meta.target, item)}
                  className={b.chipWord}
                />
              </li>
            )
          );
        })}
      </ul>
      {weak && (
        <p className={b.weak}>
          <span className={b.caption}>{t("wordbook.focus.weakTitle")}</span>
          <span className={b.text}>
            {t("wordbook.focus.weakLine", {
              kind: focusKindName(weak.kind, pack, t),
              right: Math.round(weak.right * 100),
              rest: Math.round(weak.rest * 100),
            })}
          </span>
        </p>
      )}
      {n >= PRACTICE_MIN_MISSED ? (
        <Link
          href="/play"
          onNavigate={() => startPractice(focusPractice(focus.kind), ids)}
          className={`${w.gold} ${b.action}`}
          aria-label={t("wordbook.focus.practiseAria", { n })}
        >
          {playIcon}
          {t("wordbook.focus.practise")}
        </Link>
      ) : (
        <Button
          className={`${w.gold} ${b.action}`}
          disabled
          aria-label={t("wordbook.focus.practiseTooFew", {
            n: PRACTICE_MIN_MISSED,
            count: n,
          })}
        >
          {playIcon}
          {t("wordbook.focus.practise")}
        </Button>
      )}
    </FocusFrame>
  );
}

/**
 * The board's frame and heading, with the item count when there are items
 * and the DUE count next to it, left out at 0 and a block while it loads.
 */
function FocusFrame({
  count,
  due = 0,
  children,
}: {
  count?: string;
  due?: number | null;
  children: ReactNode;
}) {
  const t = useTranslations();
  const id = useId();

  return (
    <section aria-labelledby={id} className={`${b.board} ${b.focus}`}>
      <div className={b.boardHead}>
        <h2 id={id} className={b.title}>
          {t("wordbook.focus.title")}
        </h2>
        {count && <span className={b.since}>{count}</span>}
        {due === null ? (
          <span className={`${b.block} ${b.dueBlock}`} />
        ) : (
          due > 0 && (
            <span className={b.dueCount}>
              {t("wordbook.focus.due", { n: due })}
            </span>
          )
        )}
      </div>
      {children}
    </section>
  );
}
