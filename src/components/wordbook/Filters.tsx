import { useState } from "react";

import { WORDBOOK } from "@/config/game";
import { fill, strings } from "@/i18n/strings";
import { filtersOn, type WordbookTab } from "@/lib/wordbookFilter";

import { Button } from "../ui/Button";
import { FilterDialog } from "./FilterDialog";
import { FilterFields } from "./FilterFields";
import type { WordbookNav } from "./useWordbookNav";

import w from "../wordbook.module.css";

const s = strings.wordbook;

/** The pixel funnel on FILTER. */
const funnel = (
  <svg
    className={w.funnel}
    viewBox="0 0 9 8"
    shapeRendering="crispEdges"
    aria-hidden="true"
  >
    <path
      fill="currentColor"
      d="M0 0h9v1h-9zM1 1h7v1h-7zM2 2h5v1h-5zM3 3h3v1h-3zM3 4h3v1h-3zM3 5h2v2h-2z"
    />
  </svg>
);

/**
 * A tab's search, ORDER and filters. On a desktop they stand in a side column
 * beside the list, every filter always on show. On a phone the column folds to
 * one row, the search and a FILTER button that opens them in a dialog and
 * counts the filters that are on.
 */
export function Filters({
  nav,
  tab,
  showOrder,
}: {
  nav: WordbookNav;
  tab: WordbookTab;
  showOrder: boolean;
}) {
  const [open, setOpen] = useState(false);
  const { filters } = nav.asked;
  const on = filtersOn(filters);

  return (
    <aside className={w.side} aria-label={s.toolsLabel}>
      <input
        type="search"
        className={w.search}
        aria-label={s.search}
        autoComplete="off"
        spellCheck={false}
        maxLength={WORDBOOK.searchMax}
        value={filters.text}
        onChange={(e) => nav.refine({ ...filters, text: e.target.value })}
      />
      {/* Hidden on a phone; unmounted while the dialog has the same fields, so a change plays its toggle sound once. */}
      {!open && (
        <div className={w.sideFields}>
          <FilterFields
            nav={nav}
            tab={tab}
            showOrder={showOrder}
            wide={false}
          />
        </div>
      )}
      <Button
        className={`${w.filterOpen} ${on > 0 ? w.filterOn : ""}`}
        aria-haspopup="dialog"
        aria-label={on > 0 ? fill(s.filterOn, { n: on }) : undefined}
        onClick={() => setOpen(true)}
      >
        {funnel}
        {s.filterButton}
        {on > 0 && <span className={w.filterCount}>{on}</span>}
      </Button>
      {open && (
        <FilterDialog
          nav={nav}
          tab={tab}
          showOrder={showOrder}
          onClose={() => setOpen(false)}
        />
      )}
    </aside>
  );
}
