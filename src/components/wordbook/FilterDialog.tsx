import { strings } from "@/i18n/strings";
import type { WordbookTab } from "@/lib/wordbookFilter";

import { Dialog } from "../ui/Dialog";
import { FilterFields } from "./FilterFields";
import type { WordbookNav } from "./useWordbookNav";

import w from "../wordbook.module.css";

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
  return (
    <Dialog
      title={strings.wordbook.filtersTitle}
      closeLabel={strings.title.close}
      onClose={onClose}
      className={w.filterDialog}
    >
      <FilterFields
        nav={nav}
        tab={tab}
        showOrder={showOrder}
        wide
        onClear={onClose}
      />
    </Dialog>
  );
}
