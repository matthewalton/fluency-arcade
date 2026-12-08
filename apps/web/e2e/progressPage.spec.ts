import { en } from "@fluency-arcade/core/i18n/en";
import { expect, type Page } from "@playwright/test";

import { right, seedHistory, WORDS, wrong } from "./fixtures/history";
import { expectHydrated } from "./fixtures/hydration";
import { test } from "./fixtures/signedIn";
import { escapeRegExp } from "./fixtures/text";
import { openWordbook } from "./fixtures/wordbook";

/**
 * The Progress page (#596): ALL PROGRESS in the Wordbook's PROGRESS opens
 * it, its window switch lives in the URL, and a new account sees its first
 * week. Its breakdown table (#605) switches by URL too, and a row opens to
 * its own charts.
 */

const chart = (page: Page, name: string, per: string) =>
  page.getByRole("main").getByRole("img", {
    name: new RegExp(`^${escapeRegExp(name)}, ${escapeRegExp(per)}, from `),
  });

const windowLink = (page: Page, window: keyof typeof en.progressPage.windows) =>
  page
    .getByRole("navigation", { name: en.progressPage.windowLabel })
    .getByRole("link", { name: en.progressPage.windows[window] });

test("a new account sees its first week, with no charts yet", async ({
  page,
}) => {
  await page.goto("/wordbook/progress");

  await expect(page.getByRole("main")).toContainText(en.progressPage.firstWeek);
  await expect(
    page.getByRole("main").getByText(en.progressPage.firstWeekChart),
  ).toHaveCount(3);
  await expect(
    page.getByRole("region", { name: en.progressPage.coverage.name }),
  ).toBeVisible();
});

test("ALL PROGRESS opens the Progress page, whose window switch is in the URL", async ({
  page,
  signedIn,
}) => {
  const words = WORDS.slice(0, 4);

  await seedHistory(
    signedIn.id,
    [60, 30, 10, 1].map((daysAgo) => ({
      daysAgo,
      rounds: [...words.map((w) => right(w)), wrong(WORDS[5])],
    })),
  );
  await openWordbook(page);

  const allProgress = page
    .getByRole("region", { name: en.wordbook.progress.title })
    .getByRole("link", { name: en.wordbook.progress.allProgress });

  await expectHydrated(allProgress);
  await allProgress.click();
  await expect(page).toHaveURL(/\/wordbook\/progress$/);
  await expect(
    chart(page, "Solid items", en.progressPage.per["4w"]),
  ).toBeVisible();
  await expect(windowLink(page, "4w")).toHaveAttribute("aria-current", "page");

  await windowLink(page, "3m").click();
  await expect(page).toHaveURL(/\?window=3m$/);
  await expect(
    chart(page, "Share of right answers", en.progressPage.per["3m"]),
  ).toBeVisible();
  await expect(windowLink(page, "3m")).toHaveAttribute("aria-current", "page");

  await windowLink(page, "all").click();
  await expect(page).toHaveURL(/\?window=all$/);
  await expect(
    chart(page, "Average answer time", en.progressPage.per.all),
  ).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(/\?window=3m$/);
});

const breakdown = (page: Page) =>
  page.getByRole("region", { name: en.progressPage.breakdown.name });

const byLink = (page: Page, by: keyof typeof en.progressPage.breakdown.by) =>
  breakdown(page)
    .getByRole("navigation", { name: en.progressPage.breakdown.switchLabel })
    .getByRole("link", { name: en.progressPage.breakdown.by[by] });

test("the breakdown table switches GAME, DIFFICULTY and PROMPT by URL, and a row opens to its charts", async ({
  page,
  signedIn,
}) => {
  await seedHistory(
    signedIn.id,
    [60, 30, 10, 1].map((daysAgo) => ({
      daysAgo,
      rounds: WORDS.slice(0, 4).map((w) => right(w)),
    })),
  );
  await page.goto("/wordbook/progress");

  const table = breakdown(page);
  const strike = table.getByRole("button", {
    name: new RegExp(`^${escapeRegExp(en.modes["word-strike"].toUpperCase())}`),
  });

  // Every game shows, an unplayed one as NOT PLAYED YET.
  await expect(
    table.getByText(en.progressPage.breakdown.notPlayed),
  ).toHaveCount(5);
  await expect(byLink(page, "game")).toHaveAttribute("aria-current", "page");

  await expectHydrated(strike);
  await expect(strike).toHaveAttribute("aria-expanded", "false");
  await strike.click();
  await expect(strike).toHaveAttribute("aria-expanded", "true");

  const per = `in ${en.modes["word-strike"]}, ${en.progressPage.per["4w"]}`;

  for (const name of [
    "Solid items",
    "Share of right answers",
    "Average answer time",
  ]) {
    await expect(chart(page, name, per)).toBeVisible();
  }

  // The keyboard closes it as the pointer opened it.
  await strike.press("Enter");
  await expect(strike).toHaveAttribute("aria-expanded", "false");
  await expect(chart(page, "Solid items", per)).toHaveCount(0);

  await byLink(page, "difficulty").click();
  await expect(page).toHaveURL(/\?by=difficulty$/);
  await expect(
    table.getByRole("button", {
      name: new RegExp(`^${en.difficulty.names.easy}`),
    }),
  ).toBeVisible();

  await windowLink(page, "3m").click();
  await expect(page).toHaveURL(/\?window=3m&by=difficulty$/);

  await byLink(page, "prompt").click();
  await expect(page).toHaveURL(/\?window=3m&by=prompt$/);
  await expect(byLink(page, "prompt")).toHaveAttribute("aria-current", "page");
  await expect(
    table.getByText(en.progressPage.breakdown.notPlayed),
  ).toHaveCount(3);
});
