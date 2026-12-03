import { useEffect, useState } from "react";

import { loadWordNote } from "@/server/wordNote";

/**
 * The word note for the item a game over tip names (`itemId`, null for a tip
 * that names none), loaded on the server. Undefined while loading; null for
 * no note, or a tip that names no item.
 */
export function useWordNote(
  packId: string,
  itemId: string | null,
): string | null | undefined {
  const [loaded, setLoaded] = useState<{
    key: string;
    note: string | null;
  } | null>(null);
  const key = `${packId}\u0000${itemId ?? ""}`;

  useEffect(() => {
    if (itemId === null) {
      return;
    }

    let live = true;
    const load = async () => {
      let note: string | null;

      try {
        note = await loadWordNote(packId, itemId);
      } catch {
        // Offline: the tip goes without its note.
        note = null;
      }

      if (live) {
        setLoaded({ key, note });
      }
    };

    void load();

    return () => {
      live = false;
    };
  }, [packId, itemId, key]);

  if (itemId === null) {
    return null;
  }

  return loaded?.key === key ? loaded.note : undefined;
}
