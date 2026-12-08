import type { GroupedEntry } from "@fluency-arcade/core/features/wordbook/wordbook";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { AnkiExportButton } from "./AnkiExportButton";
import { Filters } from "./Filters";
import { useBook } from "./useBook";
import type { WordbookNav } from "./useWordbookNav";

import w from "./wordbook.module.css";

/**
 * The row over the groups (board Wb52List): the search, FILTER and the Anki
 * export icon. While the list is filtered, the export takes every match.
 */
export function ListHead({
  nav,
  matches,
}: {
  nav: WordbookNav;
  /** Every match while filtering; null when not, "loading" until they arrive. */
  matches: GroupedEntry[] | "loading" | null;
}) {
  const t = useTranslations();

  const { pack } = useBook();
  const [exportFailed, setExportFailed] = useState(false);

  return (
    <>
      <div className={w.listHead}>
        <Filters nav={nav} />
        <AnkiExportButton
          pack={pack}
          filtered={matches}
          onFail={setExportFailed}
        />
      </div>
      {exportFailed && (
        <p className={`${w.intro} ${w.exportError}`} role="alert">
          {t("wordbook.ankiExportError")}
        </p>
      )}
    </>
  );
}
