import { expect, type Locator } from "@playwright/test";

/**
 * Waits until React has hydrated `locator`'s element, so a tap on it is
 * handled: a static page shows its controls before they work. React keeps
 * an element's props on it once it owns it, which is the sign used here.
 * The key is React's own, not public (checked on React 19.3): if an upgrade
 * renames it, every test that waits here times out at this line.
 */
export async function expectHydrated(locator: Locator) {
  await expect
    .poll(() =>
      locator.evaluate((el) =>
        Object.keys(el).some((key) => key.startsWith("__reactProps$")),
      ),
    )
    .toBe(true);
}
