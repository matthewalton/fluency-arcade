import { en } from "@fluency-arcade/core/i18n/en";
import { expect } from "@playwright/test";

import { test } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";
import { type Leader, LEADERS } from "./fixtures/leaderboard";

test("the leaderboard lists each mode's best runs", async ({ page }) => {
  const link = page.getByRole("link", { name: new RegExp(en.nav.leaderboard) });
  const row = (period: "week" | "all", mode: Leader["mode"]) => {
    const leader = LEADERS.find((l) => l.mode === mode);

    if (!leader) {
      throw new Error(`No ${mode} leader is seeded`);
    }

    return page
      .getByRole("tabpanel", { name: en.leaderboard.periods[period] })
      .getByRole("listitem")
      .filter({ hasText: leader.username })
      .filter({ hasText: String(leader.rounds) });
  };

  await page.goto("/");
  await expectHydrated(link);
  await link.click();
  await expect(page).toHaveURL("/leaderboard");
  await expect(row("week", "normal")).toBeVisible();

  const ultra = page.getByRole("radio", { name: en.gauntlet.modes.ultra });

  await expectHydrated(ultra);
  await ultra.click();
  await expect(row("week", "ultra")).toBeVisible();

  // A desktop shows both periods side by side; a phone shows one, as tabs.
  const all = page.getByRole("tab", { name: en.leaderboard.periods.all });

  if (await all.isVisible()) {
    await all.click();
  }

  await expect(row("all", "ultra")).toBeVisible();
});
