import { useEffect, useEffectEvent } from "react";

import { keyOwnedElsewhere } from "@/lib/keys";

/**
 * Runs `action` when `hotkey` (one letter, in lower case) is pressed, unless
 * the player is typing or a dialog or a menu is open.
 */
export function useHotkey(hotkey: string, action: () => void) {
  const onAction = useEffectEvent(action);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== hotkey || e.repeat || keyOwnedElsewhere(e)) {
        return;
      }

      e.preventDefault();
      onAction();
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [hotkey]);
}
