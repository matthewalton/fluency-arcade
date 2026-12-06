import {
  loadedPack,
  loadPack,
  onPackLoaded,
} from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useEffect, useSyncExternalStore } from "react";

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
    if (!id) {
      return;
    }

    const load = async () => {
      try {
        await loadPack(id);
      } catch {
        // Offline: stays null; the next visit asks again.
      }
    };

    void load();
  }, [id]);

  return pack;
}
