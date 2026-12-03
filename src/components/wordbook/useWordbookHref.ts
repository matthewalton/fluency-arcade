import { useMemo } from "react";

import { usePackContent } from "@/lib/usePackContent";
import { packTiers } from "@/lib/wordbookMemory";
import { wordbookHref } from "@/lib/wordbookUrl";

import { useTabMemory } from "./useTabMemory";

/**
 * Where a link into the Wordbook goes: MISSED, page 1, in the search, filters
 * and ORDER this browser remembers for the pack, so a click opens it there
 * without a redirect. The server renders plain `/wordbook`, the same tab
 * unfiltered.
 */
export function useWordbookHref(packId: string): string {
  const content = usePackContent(packId);
  const tiers = useMemo(() => (content ? packTiers(content) : []), [content]);

  return wordbookHref(useTabMemory(packId, "missed", tiers));
}
