import {
  gameName,
  tierName,
} from "@fluency-arcade/core/features/wordbook/filterNames";
import {
  isFiltering,
  LABEL_GAMES,
} from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { useTranslations } from "next-intl";

import { ToggleGroup } from "../../components/ui/ToggleGroup";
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
 * The Game and Difficulty filters, and CLEAR FILTERS while the list is
 * searched or filtered, in FILTER's dialog.
 */
export function FilterFields({
  nav,
  onClear,
}: {
  nav: WordbookNav;
  /** Runs as CLEAR FILTERS is followed, after the memory is forgotten. */
  onClear?: () => void;
}) {
  const t = useTranslations();

  const { filters } = nav.asked;
  const { tiers, refine } = nav;
  const tierOptions = ["all", ...tiers.map(String)];

  return (
    <>
      <Group
        label={t("wordbook.gameFilter")}
        cols={2}
        options={LABEL_GAMES}
        value={filters.game}
        onChange={(game) => refine({ ...filters, game })}
        renderOption={(g) => gameName(g, t)}
      />
      <Group
        label={t("wordbook.difficultyFilter")}
        cols={tierOptions.length === 4 ? 4 : 2}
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
