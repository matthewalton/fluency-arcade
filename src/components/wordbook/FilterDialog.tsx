import { strings } from "@/i18n/strings";
import {
  GAMES,
  RUNS,
  WHENS,
  type WordbookFilters,
  type WordbookTab,
} from "@/lib/wordbookFilter";

import { Dialog } from "../ui/Dialog";
import { ToggleGroup } from "../ui/ToggleGroup";
import { gameName, RUN_NAMES, tierName, WHEN_NAMES } from "./filterNames";

import w from "../wordbook.module.css";

const s = strings.wordbook;

/**
 * The FILTER panel: labelled Game, Difficulty and (MISSED only) When and Run
 * toggles; the Difficulty toggles list the tiers the pack has.
 */
export function FilterDialog({
  tiers,
  tab,
  filters,
  onChange,
  onClose,
}: {
  tiers: number[];
  tab: WordbookTab;
  filters: WordbookFilters;
  onChange: (next: WordbookFilters) => void;
  onClose: () => void;
}) {
  return (
    <Dialog
      title={s.filtersTitle}
      closeLabel={strings.title.close}
      onClose={onClose}
      className={w.filterDialog}
    >
      <span className={w.filterLabel} aria-hidden="true">
        {s.gameFilter.toUpperCase()}
      </span>
      <ToggleGroup
        label={s.gameFilter}
        className={w.filterToggles}
        orientation="vertical"
        options={GAMES}
        value={filters.game}
        onValueChange={(game) => onChange({ ...filters, game })}
        renderOption={gameName}
      />
      <span className={w.filterLabel} aria-hidden="true">
        {s.difficultyFilter.toUpperCase()}
      </span>
      <ToggleGroup
        label={s.difficultyFilter}
        className={w.filterToggles}
        orientation="vertical"
        options={["all", ...tiers.map(String)]}
        value={String(filters.tier)}
        onValueChange={(v) =>
          onChange({
            ...filters,
            tier: tiers.find((n) => String(n) === v) ?? "all",
          })
        }
        renderOption={(v) => (v === "all" ? s.filterAll : tierName(Number(v)))}
      />
      {tab === "missed" && (
        <>
          <span className={w.filterLabel} aria-hidden="true">
            {s.whenFilter.toUpperCase()}
          </span>
          <ToggleGroup
            label={s.whenFilter}
            className={w.filterToggles}
            orientation="vertical"
            options={WHENS}
            value={filters.when}
            onValueChange={(when) => onChange({ ...filters, when })}
            renderOption={(v) => WHEN_NAMES[v]}
          />
          <span className={w.filterLabel} aria-hidden="true">
            {s.runFilter.toUpperCase()}
          </span>
          <ToggleGroup
            label={s.runFilter}
            className={w.filterToggles}
            orientation="vertical"
            options={RUNS}
            value={filters.run}
            onValueChange={(run) => onChange({ ...filters, run })}
            renderOption={(v) => RUN_NAMES[v]}
          />
        </>
      )}
    </Dialog>
  );
}
