import { useState } from "react";

import { strings } from "@/i18n/strings";
import type { WordbookOrder, WordbookTab } from "@/lib/wordbookFilter";
import type { LanguagePack } from "@/packs/types";
import { loadWordbookList, type WordbookEntry } from "@/server/wordbook";

import { Button } from "../ui/Button";

import w from "../wordbook.module.css";

const s = strings.wordbook;

/**
 * EXPORT TO ANKI: builds the `.apkg` of a tab's items, in its current order,
 * in the browser: the whole list, or just the matches while the Wordbook is
 * filtered (`filtered`: null when it isn't, "loading" until the matches
 * arrive). No matches disables it. The whole list (when not filtered) and the
 * deck writer load only on tap; while they load and the deck is built the
 * button reads EXPORTING… and ignores taps, holding the idle label's width so
 * the row doesn't jump. It is aria-disabled rather than disabled so keyboard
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

  return (
    <Button
      className={`${w.plain} ${w.export}`}
      onClick={() => void exportDeck()}
      aria-disabled={busy || filtered === "loading"}
      disabled={none}
      aria-label={none ? s.ankiExportNone : undefined}
      aria-busy={busy}
    >
      {/* Both labels share one grid cell, so the button keeps the wider one's width. */}
      <span className={busy ? w.exportHidden : undefined}>{s.ankiExport}</span>
      <span className={busy ? undefined : w.exportHidden}>
        {s.ankiExporting}
      </span>
    </Button>
  );
}
