import { useQueryClient } from "@tanstack/react-query";

import type { WordbookEntry } from "@/features/wordbook/server/data/wordbookTotals";
import type {
  GameFilter,
  WordbookOrder,
  WordbookTab,
} from "@/features/wordbook/wordbookFilter";
import { wordStatsQuery } from "@/features/wordbook/wordStats";
import { langText, targetText } from "@/game/types";
import { useInterfaceLang, useStrings } from "@/i18n/StringsProvider";
import { findItem } from "@/packs";
import type { LanguagePack } from "@/packs/types";

import { LangSpan } from "../../components/LangSpan";
import { Button } from "../../components/ui/Button";
import { OpenDetails } from "./OpenDetails";
import { rowMeta } from "./rowText";

import w from "./wordbook.module.css";

const TONE_CLASS = { good: w.good, bad: w.bad } as const;

/** One item of a tab's list: its words and the stat the list sorts by; pressing it opens it to show its stats. */
export function Row({
  id,
  pack,
  entry,
  tab,
  order,
  game,
  open,
  onToggle,
}: {
  id: string;
  pack: LanguagePack;
  entry: WordbookEntry;
  tab: WordbookTab;
  order: WordbookOrder;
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
        <RowMeta entry={entry} tab={tab} order={order} />
        <span className={w.chevron} aria-hidden="true">
          <svg viewBox="0 0 7 4" shapeRendering="crispEdges">
            <path
              fill="currentColor"
              d="M0 0h1v1h-1zM6 0h1v1h-1zM1 1h1v1h-1zM5 1h1v1h-1zM2 2h1v1h-1zM4 2h1v1h-1zM3 3h1v1h-1z"
            />
          </svg>
        </span>
      </Button>
      {open && (
        <OpenDetails
          id={`${id}-details`}
          pack={pack}
          entry={entry}
          game={game}
        />
      )}
    </li>
  );
}

/** The row's right side: the stat the tab and ORDER sort by, and the line under it. */
function RowMeta({
  entry,
  tab,
  order,
}: {
  entry: WordbookEntry;
  tab: WordbookTab;
  order: WordbookOrder;
}) {
  const strings = useStrings();
  const lang = useInterfaceLang();
  const { main, sub, tone } = rowMeta(entry, tab, order, strings, lang);

  return (
    <span className={w.meta}>
      <span className={`${w.metaMain} ${tone ? TONE_CLASS[tone] : ""}`}>
        {main}
      </span>
      <span className={w.metaSub}>{sub}</span>
    </span>
  );
}
