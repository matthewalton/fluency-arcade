import { en, type InterfaceText } from "@fluency-arcade/core/i18n/en";
import { expect } from "@playwright/test";
import { createTranslator } from "next-intl";

import { openCard } from "./fixtures/duel";
import { test } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";
import { type Leader, LEADERS } from "./fixtures/leaderboard";

const messages: InterfaceText = en;
const t = createTranslator({ locale: "en", messages });

function leaderOf(mode: Leader["mode"]) {
  const leader = LEADERS.find((l) => l.mode === mode);

  if (!leader) {
    throw new Error(`No ${mode} leader is seeded`);
  }

  return leader;
}

/** A seeded leader's row as screen readers hear it, any rank (other runs may sit above it). */
function rowSentence(mode: Leader["mode"]) {
  const leader = leaderOf(mode);
  const RANK = 999;
  const text = t("leaderboard.rowAria", {
    rank: RANK,
    name: leader.username,
    rounds: leader.rounds,
  });
  const escape = (part: string) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  return new RegExp(`^${text.split(String(RANK)).map(escape).join("\\d+")}$`);
}

test("Gauntlet's LEADERBOARD lists each mode's best runs", async ({ page }) => {
  const row = (period: "week" | "all", mode: Leader["mode"]) => {
    const leader = leaderOf(mode);

    return page
      .getByRole("tabpanel", { name: en.leaderboard.periods[period] })
      .getByRole("listitem")
      .filter({ hasText: leader.username })
      .filter({ hasText: String(leader.rounds) });
  };

  await openCard(page, en.gauntlet.name, en.nav.leaderboard);
  await expect(page).toHaveURL("/leaderboard");
  await expect(row("week", "normal")).toBeVisible();

  // Screen readers hear each row as one sentence: its rank, name and rounds.
  await expect(
    row("week", "normal").getByText(rowSentence("normal")),
  ).toBeAttached();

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
