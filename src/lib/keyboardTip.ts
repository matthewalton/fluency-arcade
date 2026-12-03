type TipStorage = Pick<Storage, "getItem" | "setItem">;

const key = (code: string) => `keyboardTip.${code}`;

/**
 * Whether this device has shown the keyboard tip for a language (by BCP-47
 * code). A per-device convenience in local storage (ADR 0011), read and
 * written inside try/catch; tips closed this page load are kept too, so
 * blocked storage shows the tip again next visit, not every game.
 */
export function keyboardTipMemory(storage: () => TipStorage) {
  const closed = new Set<string>();

  const seen = (code: string): boolean => {
    if (closed.has(code)) {
      return true;
    }

    try {
      return storage().getItem(key(code)) != null;
    } catch {
      return false;
    }
  };

  const remember = (code: string) => {
    closed.add(code);

    try {
      storage().setItem(key(code), "1");
    } catch {
      // Private window or blocked storage: remembered until the page closes.
    }
  };

  return { seen, remember };
}

/** The keyboard tip's memory in this browser. */
export const keyboardTip = keyboardTipMemory(() => window.localStorage);
