import type { WordbookEntry } from "@fluency-arcade/core/features/wordbook/wordbook";
import type {
  WordbookOrder,
  WordbookTab,
} from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { loadWordbookList } from "@/features/wordbook/server/wordbook";

import { Button } from "../../components/ui/Button";
import { Tooltip } from "../../components/ui/Tooltip";
import { deckIcon } from "./WordbookIcons";

import w from "./wordbook.module.css";

/**
 * The Anki export, a small icon button with a tooltip: builds the `.apkg` of
 * a tab's items, in its current order, in the browser: the whole list, or
 * just the matches while the Wordbook is filtered (`filtered`: null when it
 * isn't, "loading" until the matches arrive). No matches disables it, and its tooltip says why. The
 * whole list (when not filtered) and the deck writer load only on tap; while
 * they load and the deck is built the button is named "Exporting to Anki…",
 * dims and ignores taps. It is aria-disabled rather than disabled so keyboard
 * focus stays on it and the tooltip still opens.
 */
export function AnkiExportButton({
  pack,
  tab,
  order,
  filtered,
  onFail,
}: {
  pack: LanguagePack;
  tab: WordbookTab;
  order: WordbookOrder;
  filtered: WordbookEntry[] | "loading" | null;
  onFail: (failed: boolean) => void;
}) {
  const t = useTranslations();

  const [busy, setBusy] = useState(false);
  const none = Array.isArray(filtered) && filtered.length === 0;

  const exportDeck = async () => {
    if (busy || none || filtered === "loading") {
      return;
    }

    setBusy(true);
    onFail(false);

    try {
      const [entries, { exportAnkiDeck }] = await Promise.all([
        filtered ?? loadWordbookList(pack.meta.id, tab, order),
        import("@/features/anki/ankiDownload"),
      ]);

      if (!entries) {
        throw new Error("The Wordbook list didn't load for the Anki export.");
      }

      await exportAnkiDeck(pack, entries, tab, new Date(), t);
    } catch (error) {
      // warn, not error: the player already sees the error line, and Next's dev overlay counts console.error as an Issue.
      console.warn(error);
      onFail(true);
    } finally {
      setBusy(false);
    }
  };

  const label = busy
    ? t("wordbook.ankiExporting")
    : none
      ? t("wordbook.ankiExportNone")
      : t("wordbook.ankiExport");

  return (
    <Tooltip text={label}>
      <Button
        className={w.export}
        onClick={() => void exportDeck()}
        aria-disabled={busy || none || filtered === "loading"}
        aria-label={label}
        aria-busy={busy}
      >
        {deckIcon}
      </Button>
    </Tooltip>
  );
}
