import { WORDBOOK } from "@fluency-arcade/core/config/game";
import { en } from "@fluency-arcade/core/i18n/en";
import { expect, type Locator, type Page } from "@playwright/test";

import { right, seedHistory, WORDS, wrong, wrongGap } from "./fixtures/history";
import { test } from "./fixtures/signedIn";
import { t } from "./fixtures/text";
import {
  openWordbook,
  wordRow,
  wordRows,
  wrongAnswer,
} from "./fixtures/wordbook";

/**
 * The Wordbook on a test player's seeded word history: its tabs, pages,
 * order, filters and search, and a word opened to its stats.
 */

/** Missed once each, newest last: more than a page of them. */
const MISSED_ONCE = WORDS.slice(1, 26);
/** Missed twice, longest ago: last under NEWEST, first under MOST MISSED. */
const MISSED_TWICE = WORDS[0];
/** Right every time, often enough for BEST. */
const KNOWN = WORDS[40];
const MISSED_COUNT = MISSED_ONCE.length + 2;

/**
 * Sets the order and filters: in the side column on a desktop, in the
 * ORDER AND FILTERS dialog behind FILTER on a phone. Then waits until the list
 * has loaded what was asked for, so the next change doesn't land mid-load.
 */
async function withFilters(
  page: Page,
  set: (tools: Locator) => Promise<unknown>,
) {
  const side = page.getByRole("complementary", {
    name: en.wordbook.toolsLabel,
  });
  const list = page.getByRole("tabpanel").getByRole("list").first();

  if (
    await side.getByRole("combobox", { name: en.wordbook.order }).isVisible()
  ) {
    await set(side);
  } else {
    const dialog = page.getByRole("dialog", {
      name: en.wordbook.filtersTitle,
    });

    // FILTER, or FILTER with the count of filters on.
    await side
      .getByRole("button", {
        name: new RegExp(`^${en.wordbook.filterButton}`),
      })
      .click();
    await set(dialog);
    await dialog.getByRole("button", { name: en.title.close }).click();
    await expect(dialog).toBeHidden();
  }

  await expect(list).not.toHaveAttribute("aria-busy", "true");
}

test.beforeEach(async ({ signedIn }) => {
  await seedHistory(signedIn.id, [
    { daysAgo: 3, rounds: [wrong(MISSED_TWICE, "el perro"), right(KNOWN)] },
    {
      daysAgo: 2,
      rounds: [
        wrong(MISSED_TWICE),
        ...Array.from({ length: 4 }, () => right(KNOWN)),
      ],
    },
    { daysAgo: 1, rounds: MISSED_ONCE.map((w) => wrong(w)) },
    { daysAgo: 1, minigameId: "gap-guard", rounds: [wrongGap()] },
  ]);
});

test("tabs and pages", async ({ page }) => {
  await openWordbook(page);
  await expect(
    page.getByRole("tab", { name: `${en.wordbook.missed} ${MISSED_COUNT}` }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(wordRows(page)).toHaveCount(WORDBOOK.pageSize);
  await expect(
    page.getByRole("status", {
      name: t("wordbook.pageAria", { page: 1, count: 2 }),
    }),
  ).toBeVisible();

  await page.getByRole("link", { name: en.wordbook.nextPage }).click();
  await expect(
    page.getByRole("status", {
      name: t("wordbook.pageAria", { page: 2, count: 2 }),
    }),
  ).toBeVisible();
  await expect(wordRows(page)).toHaveCount(MISSED_COUNT - WORDBOOK.pageSize);
  await expect(wordRow(page, MISSED_TWICE.target)).toBeVisible();

  await page.getByRole("tab", { name: `${en.wordbook.best} 1` }).click();
  await expect(wordRows(page)).toHaveCount(1);
  await expect(wordRow(page, KNOWN.target)).toBeVisible();
});

test("order, filters and search", async ({ page, isMobile }) => {
  test.slow(
    isMobile,
    "An order, three filters and a search, each a list load: past 30s on a CI phone",
  );
  await openWordbook(page);
  await expect(wordRows(page).first()).not.toContainText(MISSED_TWICE.target);

  await withFilters(page, (tools) =>
    tools
      .getByRole("combobox", { name: en.wordbook.order })
      .selectOption({ label: en.wordbook.mostMissed }),
  );
  await expect(wordRows(page).first()).toContainText(MISSED_TWICE.target);
  await expect(wordRows(page).first()).toContainText(
    t("wordbook.misses", { n: 2 }),
  );

  await withFilters(page, (tools) =>
    tools
      .getByRole("radiogroup", { name: en.wordbook.gameFilter })
      .getByRole("radio", { name: en.modes["gap-guard"].toUpperCase() })
      .check(),
  );
  await expect(
    page.getByRole("tab", {
      name: `${en.wordbook.missed} ${t("wordbook.filteredCount", { n: 1, total: MISSED_COUNT })}`,
    }),
  ).toBeVisible();
  await expect(wordRows(page)).toHaveCount(1);
  await expect(wordRows(page).first()).toContainText(t("wordbook.oneMiss"));

  await withFilters(page, (tools) =>
    tools
      .getByRole("radiogroup", { name: en.wordbook.gameFilter })
      .getByRole("radio", { name: en.wordbook.filterAll })
      .check(),
  );
  await expect(wordRows(page)).toHaveCount(WORDBOOK.pageSize);

  await page
    .getByRole("searchbox", { name: en.wordbook.search })
    .fill(MISSED_TWICE.base[0]);
  await expect(wordRows(page)).toHaveCount(1);
  await expect(wordRow(page, MISSED_TWICE.target)).toBeVisible();
});

test("a word opened to its stats", async ({ page }) => {
  await openWordbook(page, "/wordbook?page=2");

  const word = wordRow(page, MISSED_TWICE.target);

  await word.click();
  await expect(word).toHaveAttribute("aria-expanded", "true");

  const details = page.getByRole("tabpanel");

  await expect(
    details.getByText(t("wordbook.rightOf", { right: 0, total: 2 })),
  ).toBeVisible();
  await expect(wrongAnswer(page, "el perro")).toBeVisible();
  await expect(wrongAnswer(page, "zzzz")).toBeVisible();
});
