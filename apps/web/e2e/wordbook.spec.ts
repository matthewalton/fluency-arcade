import { WORDBOOK } from "@fluency-arcade/core/config/game";
import { en } from "@fluency-arcade/core/i18n/en";
import { expect, type Page } from "@playwright/test";

import {
  GAP,
  right,
  seedHistory,
  WORDS,
  wrong,
  wrongGap,
} from "./fixtures/history";
import { test } from "./fixtures/signedIn";
import { t } from "./fixtures/text";
import {
  answersChart,
  group,
  groupRows,
  openWordbook,
  wordRow,
} from "./fixtures/wordbook";

/**
 * The Wordbook on a test player's seeded word history: every item grouped
 * by its label, SHOW 20 MORE, the search and filters, and a word opened to
 * why it has its label and its stats.
 */

/** Missed once each, a day ago: DUE, more than a group's first rows. */
const MISSED = WORDS.slice(1, 8);
/** Right four times today: LEARNING. */
const LEARNING = WORDS[20];
/** Right once today: NEW. */
const NEW = WORDS[21];
/** Right over two months, the last a day ago: SOLID. */
const SOLID = WORDS[22];
/** Every DUE item: the missed words and the gap sentence's item. */
const DUE_COUNT = new Set([...MISSED.map((w) => w.id), GAP.tests]).size;

test.beforeEach(async ({ signedIn }) => {
  await seedHistory(signedIn.id, [
    ...[60, 55, 40].map((daysAgo) => ({ daysAgo, rounds: [right(SOLID)] })),
    {
      daysAgo: 1,
      rounds: [right(SOLID), ...MISSED.map((w) => wrong(w, "el perro"))],
    },
    { daysAgo: 1, minigameId: "gap-guard", rounds: [wrongGap()] },
    {
      daysAgo: 0,
      rounds: [...Array.from({ length: 4 }, () => right(LEARNING)), right(NEW)],
    },
  ]);
});

/**
 * A group's header names its label and its count: `n` of `total` while
 * filtered. Screen readers hear the count in words.
 */
const expectCount = async (
  page: Page,
  label: "due" | "learning" | "new" | "solid",
  n: number,
  total?: number,
) => {
  const name = en.wordbook.labels[label];
  const [shown, heard] =
    total === undefined
      ? [String(n), t("wordbook.groupCountAria", { n })]
      : [
          t("wordbook.filteredCount", { n, total }),
          t("wordbook.groupFilteredAria", { n, total }),
        ];
  const heading = group(page, label).getByRole("heading");

  await expect(heading).toContainText(`${name}${shown}`);
  await expect(heading.getByRole("button")).toHaveAccessibleName(
    new RegExp(`^${name} ${heard}\\b`),
  );
};

test("every item in its label's group, and SHOW MORE", async ({ page }) => {
  await openWordbook(page);
  await expectCount(page, "due", DUE_COUNT);
  await expectCount(page, "learning", 1);
  await expectCount(page, "new", 1);
  await expectCount(page, "solid", 1);
  await expect(groupRows(page, "due")).toHaveCount(WORDBOOK.groupFirst);
  await expect(groupRows(page, "learning")).toContainText([LEARNING.target]);
  await expect(groupRows(page, "new")).toContainText([NEW.target]);
  await expect(groupRows(page, "solid")).toContainText([SOLID.target]);

  await page
    .getByRole("link", {
      name: t("wordbook.showMore", { n: DUE_COUNT - WORDBOOK.groupFirst }),
    })
    .click();
  await expect(page).toHaveURL(
    `/wordbook?due=${String(WORDBOOK.groupFirst + WORDBOOK.groupMore)}`,
  );
  await expect(groupRows(page, "due")).toHaveCount(DUE_COUNT);
});

test("search and filters count the matches in each group", async ({ page }) => {
  await openWordbook(page);
  await page
    .getByRole("searchbox", { name: en.wordbook.search })
    .fill(LEARNING.base[0]);
  await expectCount(page, "learning", 1, 1);
  await expect(group(page, "due")).toBeHidden();
  await expect(group(page, "solid")).toBeHidden();

  await page.getByRole("searchbox", { name: en.wordbook.search }).fill("");
  await page
    .getByRole("button", { name: new RegExp(`^${en.wordbook.filterButton}`) })
    .click();

  const dialog = page.getByRole("dialog", { name: en.wordbook.filterTitle });

  await dialog
    .getByRole("radiogroup", { name: en.wordbook.gameFilter })
    .getByRole("radio", { name: en.modes["gap-guard"].toUpperCase() })
    .check();
  await dialog.getByRole("button", { name: en.title.close }).click();
  await expectCount(page, "due", 1, DUE_COUNT);
  await expect(group(page, "learning")).toBeHidden();

  await page.getByRole("searchbox", { name: en.wordbook.search }).fill("zzzz");
  await expect(page.getByText(en.wordbook.noMatchesTitle)).toBeVisible();
  await page.getByRole("link", { name: en.wordbook.clearFilters }).click();
  await expect(page).toHaveURL("/wordbook");
  await expectCount(page, "due", DUE_COUNT);
});

test("a word opened to its card: DUE, its facts and its game", async ({
  page,
}) => {
  // An old tab and page in the URL open the Wordbook all the same. Every
  // DUE row shows: the missed words tie, so any of them may sort past the
  // group's first rows.
  await openWordbook(page, "/wordbook?tab=best&page=2&order=most&due=25");

  const word = wordRow(page, MISSED[0].target);

  await word.click();
  await expect(word).toHaveAttribute("aria-expanded", "true");
  await expect(
    group(page, "due").getByText(en.wordbook.card.howWell),
  ).toBeVisible();
  await expect(
    group(page, "due").getByText(t("wordbook.card.rightOf", { total: 1 }), {
      exact: true,
    }),
  ).toBeVisible();
  await expect(answersChart(page, 1, /wrong$/)).toBeVisible();
});
