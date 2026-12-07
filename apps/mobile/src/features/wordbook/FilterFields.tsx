import {
  gameName,
  orderName,
  runName,
  tierName,
  whenName,
} from "@fluency-arcade/core/features/wordbook/filterNames";
import {
  GAMES,
  ORDERS,
  RUNS,
  WHENS,
  type WordbookFilters,
} from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { useTranslations } from "use-intl";

import { FilterGroup } from "./FilterGroup";
import type { WordbookPlace } from "./Wordbook";

/**
 * ORDER AND FILTERS' groups, as the web's `FilterFields`: MISSED's ORDER
 * (`showOrder`), Game and Difficulty, then MISSED's When and Run. Each
 * choice applies at once.
 */
export function FilterFields({
  place,
  onPlace,
  tiers,
  showOrder,
}: {
  place: WordbookPlace;
  onPlace: (place: WordbookPlace) => void;
  tiers: readonly number[];
  showOrder: boolean;
}) {
  const t = useTranslations();
  const { filters } = place;
  const tierOptions = ["all", ...tiers.map(String)];
  const refine = (change: Partial<WordbookFilters>) =>
    onPlace({ ...place, filters: { ...filters, ...change } });

  return (
    <>
      {showOrder && (
        <FilterGroup
          label={t("wordbook.order")}
          cols={2}
          options={ORDERS}
          value={place.order}
          onChange={(order) => onPlace({ ...place, order })}
          nameOf={(o) => orderName(o, t)}
        />
      )}
      <FilterGroup
        label={t("wordbook.gameFilter")}
        cols={2}
        options={GAMES}
        value={filters.game}
        onChange={(game) => refine({ game })}
        nameOf={(g) => gameName(g, t)}
      />
      <FilterGroup
        label={t("wordbook.difficultyFilter")}
        cols={tierOptions.length === 4 ? 4 : 2}
        options={tierOptions}
        value={String(filters.tier)}
        onChange={(v) =>
          refine({ tier: tiers.find((n) => String(n) === v) ?? "all" })
        }
        nameOf={(v) =>
          v === "all" ? t("wordbook.filterAll") : tierName(Number(v), t)
        }
      />
      {place.tab === "missed" && (
        <>
          <FilterGroup
            label={t("wordbook.whenFilter")}
            cols={3}
            options={WHENS}
            value={filters.when}
            onChange={(when) => refine({ when })}
            nameOf={(w) => whenName(w, t)}
          />
          <FilterGroup
            label={t("wordbook.runFilter")}
            cols={3}
            options={RUNS}
            value={filters.run}
            onChange={(run) => refine({ run })}
            nameOf={(r) => runName(r, t)}
          />
        </>
      )}
    </>
  );
}
