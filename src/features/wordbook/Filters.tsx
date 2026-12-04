import { useState } from "react";

import { WORDBOOK } from "@/config/game";
import {
  filtersOn,
  type WordbookTab,
} from "@/features/wordbook/wordbookFilter";
import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";

import { Button } from "../../components/ui/Button";
import { FilterDialog } from "./FilterDialog";
import { FilterFields } from "./FilterFields";
import type { WordbookNav } from "./useWordbookNav";
import { funnel } from "./WordbookIcons";

import w from "./wordbook.module.css";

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
  const strings = useStrings();
  const s = strings.wordbook;

  const [open, setOpen] = useState(false);
  const { filters } = nav.asked;
  const on = filtersOn(filters);

  return (
    <aside className={w.side} aria-label={s.toolsLabel}>
      <span data-focus-field>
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
      </span>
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
