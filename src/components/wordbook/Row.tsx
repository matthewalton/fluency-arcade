import { langText } from "@/game/types";
import type {
  GameFilter,
  WordbookOrder,
  WordbookTab,
} from "@/lib/wordbookFilter";
import { findItem } from "@/packs";
import type { LanguagePack } from "@/packs/types";
import type { WordbookDetail, WordbookEntry } from "@/server/wordbook";

import { LangSpan } from "../LangSpan";
import { Button } from "../ui/Button";
import { OpenDetails } from "./OpenDetails";
import { rowMeta } from "./rowText";

import w from "../wordbook.module.css";

const TONE_CLASS = { good: w.good, bad: w.bad } as const;

/** One item of a tab's list: its words and the stat the list sorts by; it opens to show its stats. */
export function Row({
  id,
  pack,
  entry,
  tab,
  order,
  game,
  open,
  detail,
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
  /** The open row's details streaming in; null while the URL naming them loads. */
  detail: Promise<WordbookDetail | null> | null;
  onToggle: () => void;
}) {
  const item = findItem(pack, entry.itemId);

  if (!item) {
    return null;
  }

  const { target, base } = pack.meta;
  const baseWord = item.kind === "word" ? item.base[0] : item.base;
  const { main, sub, tone } = rowMeta(entry, tab, order);

  return (
    <li className={`${w.row} ${open ? w.rowOpen : ""}`}>
      <Button
        className={w.head}
        aria-expanded={open}
        aria-controls={`${id}-details`}
        onClick={onToggle}
      >
        <span className={w.words}>
          <LangSpan t={langText(target, item.target)} className={w.target} />
          <LangSpan t={langText(base, baseWord)} className={w.base} />
        </span>
        <span className={w.meta}>
          <span className={`${w.metaMain} ${tone ? TONE_CLASS[tone] : ""}`}>
            {main}
          </span>
          <span className={w.metaSub}>{sub}</span>
        </span>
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
          detail={detail}
        />
      )}
    </li>
  );
}
