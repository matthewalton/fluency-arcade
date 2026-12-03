import { useState } from "react";

import { strings } from "@/i18n/strings";
import type { WordbookOrder, WordbookTab } from "@/lib/wordbookFilter";
import type { LanguagePack } from "@/packs/types";
import { loadWordbookList, type WordbookEntry } from "@/server/wordbook";

import { Button } from "../ui/Button";
import { Tooltip } from "../ui/Tooltip";

import w from "../wordbook.module.css";

const s = strings.wordbook;

/** A pixel card stack with a down arrow: a deck to download. */
const deckIcon = (
  <svg viewBox="0 0 11 11" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="var(--muted)" d="M3 0h8v1h-8zM10 1h1v7h-1z" />
    <path
      fill="currentColor"
      d="M0 2h9v1h-9zM0 3h1v7h-1zM8 3h1v7h-1zM0 10h9v1h-9zM4 4h1v4h-1zM2 6h1v1h-1zM6 6h1v1h-1zM3 7h1v1h-1zM5 7h1v1h-1z"
    />
  </svg>
);

/**
 * The Anki export, a small icon button with a tooltip: builds the `.apkg` of
 * a tab's items, in its current order, in the browser: the whole list, or
 * just the matches while the Wordbook is filtered (`filtered`: null when it
 * isn't, "loading" until the matches arrive). No matches disables it. The
 * whole list (when not filtered) and the deck writer load only on tap; while
 * they load and the deck is built the button is named "Exporting to Anki…",
 * dims and ignores taps. It is aria-disabled rather than disabled so keyboard
 * focus stays on it.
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
  const [busy, setBusy] = useState(false);

  const exportDeck = async () => {
    if (busy || filtered === "loading") {
      return;
    }

    setBusy(true);
    onFail(false);

    try {
      const [entries, { exportAnkiDeck }] = await Promise.all([
        filtered ?? loadWordbookList(pack.meta.id, tab, order),
        import("@/lib/ankiDownload"),
      ]);

      if (!entries) {
        throw new Error("The Wordbook list didn't load for the Anki export.");
      }

      await exportAnkiDeck(pack, entries, tab, new Date());
    } catch (error) {
      // warn, not error: the player already sees the error line, and Next's dev overlay counts console.error as an Issue.
      console.warn(error);
      onFail(true);
    } finally {
      setBusy(false);
    }
  };

  const none = Array.isArray(filtered) && filtered.length === 0;

  const label = busy ? s.ankiExporting : s.ankiExport;

  return (
    <Tooltip text={label}>
      <Button
        className={w.export}
        onClick={() => void exportDeck()}
        aria-disabled={busy || filtered === "loading"}
        disabled={none}
        aria-label={none ? s.ankiExportNone : label}
        aria-busy={busy}
      >
        {deckIcon}
      </Button>
    </Tooltip>
  );
}
