import {
  gameName,
  tierName,
} from "@fluency-arcade/core/features/wordbook/filterNames";
import {
  GAMES,
  type WordbookFilters,
} from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { useTranslations } from "use-intl";

import { FilterGroup } from "./FilterGroup";

/** The filters' groups, as the web's `FilterFields`: Game and Difficulty. Each choice applies at once. */
export function FilterFields({
  filters,
  onFilters,
  tiers,
}: {
  filters: WordbookFilters;
  onFilters: (filters: WordbookFilters) => void;
  tiers: readonly number[];
}) {
  const t = useTranslations();
  const tierOptions = ["all", ...tiers.map(String)];

  return (
    <>
      <FilterGroup
        label={t("wordbook.gameFilter")}
        cols={2}
        options={GAMES}
        value={filters.game}
        onChange={(game) => onFilters({ ...filters, game })}
        nameOf={(g) => gameName(g, t)}
      />
      <FilterGroup
        label={t("wordbook.difficultyFilter")}
        cols={tierOptions.length === 4 ? 4 : 2}
        options={tierOptions}
        value={String(filters.tier)}
        onChange={(v) =>
          onFilters({
            ...filters,
            tier: tiers.find((n) => String(n) === v) ?? "all",
          })
        }
        nameOf={(v) =>
          v === "all" ? t("wordbook.filterAll") : tierName(Number(v), t)
        }
      />
    </>
  );
}
