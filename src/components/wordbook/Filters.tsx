import { useRef, useState } from "react";

import { WORDBOOK } from "@/config/game";
import { fill, strings } from "@/i18n/strings";
import type { WordbookFilters, WordbookTab } from "@/lib/wordbookFilter";

import { Button } from "../ui/Button";
import { FilterDialog } from "./FilterDialog";
import { chipsOf } from "./filterNames";

import w from "../wordbook.module.css";

const s = strings.wordbook;

/**
 * The search box (named by an aria label) and a FILTER button above a tab's
 * list. The button opens the filter panel and shows how many filters are on;
 * each one on also shows as a small chip under the row, with a × to remove it.
 */
export function Filters({
  tiers,
  tab,
  filters,
  onChange,
}: {
  tiers: number[];
  tab: WordbookTab;
  filters: WordbookFilters;
  onChange: (next: WordbookFilters) => void;
}) {
  const filterButton = useRef<HTMLButtonElement>(null);
  const chipList = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const chips = chipsOf(filters);
  // The × that removes a chip is gone afterwards, so focus moves on first: to
  // the other chip's ×, or to FILTER when it was the last one.
  const removeChip = (clicked: HTMLButtonElement, next: WordbookFilters) => {
    const other = [
      ...(chipList.current?.querySelectorAll("button") ?? []),
    ].find((b) => b !== clicked);

    (other ?? filterButton.current)?.focus();
    onChange(next);
  };

  return (
    <div className={w.filters}>
      <div className={w.filterRow}>
        <input
          type="search"
          className={w.search}
          aria-label={s.search}
          autoComplete="off"
          spellCheck={false}
          maxLength={WORDBOOK.searchMax}
          value={filters.text}
          onChange={(e) => onChange({ ...filters, text: e.target.value })}
        />
        <Button
          ref={filterButton}
          className={w.plain}
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          {chips.length > 0
            ? fill(s.filterCount, { n: chips.length })
            : s.filterButton}
        </Button>
      </div>
      {open && (
        <FilterDialog
          tiers={tiers}
          tab={tab}
          filters={filters}
          onChange={onChange}
          onClose={() => setOpen(false)}
        />
      )}
      {chips.length > 0 && (
        <ul ref={chipList} className={w.chips}>
          {chips.map((c) => (
            <li key={c.key} className={w.chip}>
              {c.text}
              <Button
                className={w.chipX}
                aria-label={fill(s.removeFilter, { filter: c.text })}
                onClick={(e) => removeChip(e.currentTarget, c.clear)}
              >
                ×
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
