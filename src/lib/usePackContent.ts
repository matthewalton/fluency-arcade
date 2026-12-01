"use client";

import { useEffect, useSyncExternalStore } from "react";
import { loadedPack, loadPack, onPackLoaded } from "@/packs";
import type { LanguagePack } from "@/packs/types";

/**
 * The whole pack once its words and gaps have arrived, null until then (and on
 * the server, so the static page hydrates unchanged). Screens that need content
 * keep the same-sized frame while it is null, so nothing shifts when it lands;
 * null `id` loads nothing.
 */
export function usePackContent(id: string | null): LanguagePack | null {
  const pack = useSyncExternalStore(
    onPackLoaded,
    () => (id ? loadedPack(id) : null),
    () => null,
  );
  useEffect(() => {
    // Offline: stays null; the next visit asks again.
    if (id) loadPack(id).catch(() => {});
  }, [id]);
  return pack;
}
