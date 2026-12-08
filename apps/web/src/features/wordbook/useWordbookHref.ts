import { packTiers } from "@fluency-arcade/core/features/wordbook/wordbookFilter";

import { usePackContent } from "@/features/language/usePackContent";
import { wordbookHref } from "@/features/wordbook/wordbookUrl";

import { useWordbookMemory } from "./useWordbookMemory";

/**
 * Where a link into the Wordbook goes: in the search and filters this
 * browser remembers for the pack, so a click opens it there without a
 * redirect. The server renders plain `/wordbook`, unfiltered.
 */
export function useWordbookHref(packId: string): string {
  const content = usePackContent(packId);
  const tiers = content ? packTiers(content) : [];

  return wordbookHref(useWordbookMemory(packId, tiers));
}
