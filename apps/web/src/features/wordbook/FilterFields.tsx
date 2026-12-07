import {
  gameName,
  runName,
  tierName,
  whenName,
} from "@fluency-arcade/core/features/wordbook/filterNames";
import {
  GAMES,
  isFiltering,
  RUNS,
  WHENS,
  type WordbookTab,
} from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { useTranslations } from "next-intl";

import { ToggleGroup } from "../../components/ui/ToggleGroup";
import { OrderSelect } from "./OrderSelect";
import type { WordbookNav } from "./useWordbookNav";
import { WordbookLink } from "./WordbookLink";

import w from "./wordbook.module.css";

/** A filter group: its capital label over joined toggles, `cols` to a row. */
function Group<T extends string>({
  label,
  cols,
  options,
  value,
  onChange,
  renderOption,
}: {
  label: string;
  cols: 2 | 3 | 4;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  renderOption: (option: T) => string;
}) {
  return (
    <div className={w.field}>
      <span className={w.fieldLabel} aria-hidden="true">
        {label.toUpperCase()}
      </span>
      <ToggleGroup
        label={label}
        className={`${w.toggleGrid} ${w[`cols${String(cols)}`]}`}
        options={options}
        value={value}
        onValueChange={onChange}
        renderOption={renderOption}
      />
    </div>
  );
}

/**
 * The ORDER select (MISSED with two items or more), the Game, Difficulty and
 * (MISSED only) When and Run filters, and CLEAR FILTERS while the list is
 * searched or filtered: in the desktop side column, or in the phone's dialog
 * (`wide`, where Difficulty fits on one row).
 */
export function FilterFields({
  nav,
  tab,
  showOrder,
  wide,
  onClear,
}: {
  nav: WordbookNav;
  tab: WordbookTab;
  showOrder: boolean;
  wide: boolean;
  /** Runs as CLEAR FILTERS is followed, after the tab's memory is forgotten. */
  onClear?: () => void;
}) {
  const t = useTranslations();

  const { filters, query } = nav.asked;
  const { tiers, refine } = nav;
  const tierOptions = ["all", ...tiers.map(String)];

  return (
    <>
      {showOrder && <OrderSelect value={query.order} onChange={nav.reorder} />}
      <Group
        label={t("wordbook.gameFilter")}
        cols={2}
        options={GAMES}
        value={filters.game}
        onChange={(game) => refine({ ...filters, game })}
        renderOption={(g) => gameName(g, t)}
      />
      <Group
        label={t("wordbook.difficultyFilter")}
        cols={wide && tierOptions.length === 4 ? 4 : 2}
        options={tierOptions}
        value={String(filters.tier)}
        onChange={(v) =>
          refine({
            ...filters,
            tier: tiers.find((n) => String(n) === v) ?? "all",
          })
        }
        renderOption={(v) =>
          v === "all" ? t("wordbook.filterAll") : tierName(Number(v), t)
        }
      />
      {tab === "missed" && (
        <>
          <Group
            label={t("wordbook.whenFilter")}
            cols={3}
            options={WHENS}
            value={filters.when}
            onChange={(when) => refine({ ...filters, when })}
            renderOption={(v) => whenName(v, t)}
          />
          <Group
            label={t("wordbook.runFilter")}
            cols={3}
            options={RUNS}
            value={filters.run}
            onChange={(run) => refine({ ...filters, run })}
            renderOption={(v) => runName(v, t)}
          />
        </>
      )}
      {isFiltering(filters) && (
        <WordbookLink
          href={nav.clearHref}
          className={w.clear}
          onClick={() => {
            nav.forget();
            onClear?.();
          }}
        >
          {t("wordbook.clearFilters")}
        </WordbookLink>
      )}
    </>
  );
}
