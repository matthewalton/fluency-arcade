"use client";

import { WORDBOOK } from "@fluency-arcade/core/config/game";
import type { TroubleWord } from "@fluency-arcade/core/features/wordbook/troubleWords";
import { langText } from "@fluency-arcade/core/game/types";
import { findItem } from "@fluency-arcade/core/packs/index";
import { useTranslations } from "next-intl";
import { useId } from "react";

import { LangSpan } from "../../components/LangSpan";
import { useBook } from "./useBook";

import b from "./boards.module.css";

/**
 * TROUBLE WORDS: the items the account keeps missing, all time, each with
 * its target word, main meaning and how many it got right. Rows are not
 * links. None yet: one line.
 */
export function TroubleWords({ trouble }: { trouble: TroubleWord[] }) {
  const t = useTranslations();
  const id = useId();

  return (
    <div role="group" aria-labelledby={id} className={b.part}>
      <h3 id={id} className={`${b.caption} ${b.partTitle}`}>
        {t("wordbook.focus.troubleTitle")}
      </h3>
      <div className={b.troubleBox}>
        {trouble.length === 0 ? (
          <p className={b.noTrouble}>{t("wordbook.focus.noTrouble")}</p>
        ) : (
          <ul className={b.troubleList}>
            {trouble.map((word) => (
              <TroubleRow key={word.itemId} word={word} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/** One trouble word: its target word over its main meaning, and its right answers. */
function TroubleRow({
  word: { itemId, right, total, missedLast },
}: {
  word: TroubleWord;
}) {
  const t = useTranslations();
  const { pack } = useBook();
  const item = findItem(pack, itemId);

  if (!item) {
    return null;
  }

  const { target, base } = pack.meta;
  const meaning = item.kind === "word" ? item.base[0] : item.base;

  return (
    <li className={b.troubleRow}>
      <span className={b.troubleWord}>
        <LangSpan
          t={langText(target, item.target)}
          className={b.troubleTarget}
        />
        <LangSpan t={langText(base, meaning)} className={b.troubleMeaning} />
      </span>
      <span className={b.troubleStat}>
        <span className={b.troubleRight}>
          {t("wordbook.focus.troubleRight", { right, total })}
        </span>
        {missedLast >= WORDBOOK.troubleMissedLast && (
          <span className={b.troubleMissed}>
            {t("wordbook.focus.troubleMissed", { n: missedLast })}
          </span>
        )}
      </span>
    </li>
  );
}
