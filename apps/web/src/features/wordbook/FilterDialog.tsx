import type { WordbookTab } from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { useTranslations } from "next-intl";

import { Dialog } from "../../components/ui/Dialog";
import { FilterFields } from "./FilterFields";
import type { WordbookNav } from "./useWordbookNav";

import w from "./wordbook.module.css";

/** The phone's ORDER AND FILTERS dialog: what the desktop side column shows below the search. */
export function FilterDialog({
  nav,
  tab,
  showOrder,
  onClose,
}: {
  nav: WordbookNav;
  tab: WordbookTab;
  showOrder: boolean;
  onClose: () => void;
}) {
  const t = useTranslations();

  return (
    <Dialog
      title={t("wordbook.filtersTitle")}
      closeLabel={t("title.close")}
      onClose={onClose}
      className={w.filterDialog}
    >
      {/* Scrolls when the options are taller than the dialog; the title and × stay put. */}
      <div className={w.filterBody}>
        <FilterFields
          nav={nav}
          tab={tab}
          showOrder={showOrder}
          wide
          onClear={onClose}
        />
      </div>
    </Dialog>
  );
}
