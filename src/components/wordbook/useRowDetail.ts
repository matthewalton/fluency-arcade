import { useEffect, useState } from "react";

import { loadWordbookItem, type WordbookDetail } from "@/server/wordbook";

/**
 * The one row open on a page, and its details from the round log, read when
 * it opens (the server keeps them cached). The row closes when the page,
 * tab or filters change (`view`, the URL asked for).
 */
export function useRowDetail(packId: string, view: string) {
  const [open, setOpen] = useState<{ view: string; itemId: string } | null>(
    null,
  );
  const [loaded, setLoaded] = useState<{
    itemId: string;
    detail: WordbookDetail | "failed";
  } | null>(null);
  const openId = open?.view === view ? open.itemId : null;

  useEffect(() => {
    if (!openId) {
      return;
    }

    let live = true;
    const load = async () => {
      let detail: WordbookDetail | "failed";

      try {
        detail = (await loadWordbookItem(packId, openId)) ?? "failed";
      } catch {
        // The opened row shows a dash for each stat it couldn't read.
        detail = "failed";
      }

      if (live) {
        setLoaded({ itemId: openId, detail });
      }
    };

    void load();

    return () => {
      live = false;
    };
  }, [packId, openId]);

  return {
    openId,
    /** The open row's details; undefined while they load. */
    detail: openId && loaded?.itemId === openId ? loaded.detail : undefined,
    toggle: (itemId: string) =>
      setOpen(openId === itemId ? null : { view, itemId }),
  };
}

export type RowDetail = ReturnType<typeof useRowDetail>;
