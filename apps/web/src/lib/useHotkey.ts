import { useEffect } from "react";

import { keyOwnedElsewhere } from "@/lib/keys";

/**
 * Runs `action` when `hotkey` (one letter, in lower case) is pressed, unless
 * the player is typing or a dialog or a menu is open.
 */
export function useHotkey(hotkey: string, action: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== hotkey || e.repeat || keyOwnedElsewhere(e)) {
        return;
      }

      e.preventDefault();
      action();
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [hotkey, action]);
}
