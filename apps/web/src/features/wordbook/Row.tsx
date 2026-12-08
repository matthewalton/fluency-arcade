import { labelMeta } from "@fluency-arcade/core/features/wordbook/labelText";
import type { GroupedEntry } from "@fluency-arcade/core/features/wordbook/wordbook";
import type { GameFilter } from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { langText, targetText } from "@fluency-arcade/core/game/types";
import { findItem } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";

import { wordStatsQuery } from "@/features/wordbook/wordStats";

import { LangSpan } from "../../components/LangSpan";
import { Button } from "../../components/ui/Button";
import { OpenDetails } from "./OpenDetails";
import { chevron } from "./WordbookIcons";

import w from "./wordbook.module.css";

const TONE_CLASS = { good: w.good, bad: w.bad } as const;

/** One item of a label's group: its words and its label's stat; pressing it opens it to show why it has the label and its stats. */
export function Row({
  id,
  pack,
  entry,
  at,
  game,
  open,
  onToggle,
}: {
  id: string;
  pack: LanguagePack;
  entry: GroupedEntry;
  /** When the labels were worked out, for the WHY line. */
  at: Date;
  /** The Game filter, so the opened row's run is the one RUN filtered by. */
  game: GameFilter;
  open: boolean;
  onToggle: () => void;
}) {
  const queryClient = useQueryClient();
  const item = findItem(pack, entry.itemId);

  if (!item) {
    return null;
  }

  const { target, base } = pack.meta;
  const baseWord = item.kind === "word" ? item.base[0] : item.base;
  // Pressing, hovering or focusing fetches the stats, so most opens show them
  // at once (a tap starts the fetch on pointerdown, before its click).
  const prefetch = async () => {
    try {
      await queryClient.query(wordStatsQuery(pack.meta.id, entry.itemId));
    } catch {
      // Nothing to show yet: opening the row asks again and shows the failure.
    }
  };

  return (
    <li className={`${w.row} ${open ? w.rowOpen : ""}`}>
      <Button
        className={w.head}
        onClick={onToggle}
        onPointerDown={() => {
          void prefetch();
        }}
        onPointerEnter={() => {
          void prefetch();
        }}
        onFocus={() => {
          void prefetch();
        }}
        aria-expanded={open}
        aria-controls={`${id}-details`}
      >
        <span className={w.words}>
          <LangSpan t={targetText(target, item)} className={w.target} />
          <LangSpan t={langText(base, baseWord)} className={w.base} />
        </span>
        <RowMeta entry={entry} />
        {chevron}
      </Button>
      {open && (
        <OpenDetails
          id={`${id}-details`}
          pack={pack}
          entry={entry}
          at={at}
          game={game}
        />
      )}
    </li>
  );
}

/** The row's right side: its label's stat, and the line under it. */
function RowMeta({ entry }: { entry: GroupedEntry }) {
  const t = useTranslations();
  const { main, sub, tone } = labelMeta(entry.label, entry, t);

  return (
    <span className={w.meta}>
      <span className={`${w.metaMain} ${tone ? TONE_CLASS[tone] : ""}`}>
        {main}
      </span>
      <span className={w.metaSub}>{sub}</span>
    </span>
  );
}
