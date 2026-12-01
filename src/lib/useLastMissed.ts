"use client";

import { useEffect, useState } from "react";
import type { PromptKind } from "@/game/types";
import { loadMissed } from "./history";
import { missedCache, missedKeyOf, scopeOf } from "./wordbookCache";

/** The account's missed items (ids) per prompt kind; a kind is missing until it loads. */
export type MissedLists = Partial<Record<PromptKind, string[]>>;

const KINDS: PromptKind[] = ["toTarget", "toBase", "gap"];

/** What the session has already loaded of the account's missed lists in this pack. */
function seen(scope: string): MissedLists {
  const lists: MissedLists = {};
  for (const kind of KINDS) {
    const ids = missedCache.peek(missedKeyOf(scope, kind));
    if (ids) lists[kind] = ids;
  }
  return lists;
}

/**
 * The signed-in account's missed items in this pack, for the Wordbook's
 * practice counts. Null for a guest. Lists kept from an earlier visit show at
 * once; a duel sent clears them.
 */
export function useLastMissed(packId: string, userId: string | null): MissedLists | null {
  const key = `${userId}\u0000${packId}`;
  const [loaded, setLoaded] = useState<{ key: string; lists: MissedLists }>({ key, lists: {} });

  useEffect(() => {
    if (!userId) return;
    let live = true;
    const scope = scopeOf(userId, packId);
    for (const kind of KINDS) {
      if (missedCache.peek(missedKeyOf(scope, kind))) continue;
      missedCache
        .load(missedKeyOf(scope, kind), () => loadMissed(packId, kind))
        .then((itemIds) => {
          if (!live || !itemIds) return;
          setLoaded((prev) => ({ key, lists: { ...(prev.key === key ? prev.lists : {}), [kind]: itemIds } }));
        })
        .catch(() => {
          // Offline: the count stays hidden and practice stays off.
        });
    }
    return () => {
      live = false;
    };
  }, [packId, userId, key]);

  if (!userId) return null;
  return { ...seen(scopeOf(userId, packId)), ...(loaded.key === key ? loaded.lists : {}) };
}
