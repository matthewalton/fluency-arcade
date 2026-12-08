import { en } from "@fluency-arcade/core/i18n/en";
import meta from "@fluency-arcade/core/packs/es-en/meta.json";
import { expect, type Page } from "@playwright/test";

import { right, seedHistory, WORDS, wrong } from "./fixtures/history";
import { expectHydrated } from "./fixtures/hydration";
import { test } from "./fixtures/signedIn";
import { t } from "./fixtures/text";
import { wordRow, wrongAnswer } from "./fixtures/wordbook";

/**
 * An opened Wordbook row's HISTORY, WHERE and MIXED UP WITH, on one word's
 * seeded history in two games, and the Game filter changing HISTORY but not
 * WHERE.
 */

const WORD = WORDS[30];
/** Typed for WORD: another pack word's answer, so MIXED UP WITH names it. */
const OTHER = WORDS[31];
const WORD_STRIKE = t("wordbook.gameWay", {
  game: en.modes["word-strike"],
  direction: t("wordbook.toLanguage", { language: meta.target.name }),
});

const FASTER = t("wordbook.speed.faster", { before: "3.0s", now: "2.0s" });

test.beforeEach(async ({ signedIn }) => {
  const timed = (ms: number) => ({ ...right(WORD), answerMs: ms });

  await seedHistory(signedIn.id, [
    {
      daysAgo: 3,
      minigameId: "matching-pairs",
      rounds: Array.from({ length: 3 }, () => ({
        ...timed(4000),
        promptKind: "matchToTarget" as const,
      })),
    },
    { daysAgo: 2, rounds: [timed(3000), timed(3000), timed(3000)] },
    {
      daysAgo: 1,
      rounds: [
        ...Array.from({ length: 4 }, () => wrong(WORD, OTHER.target)),
        timed(2000),
        timed(2000),
        timed(2000),
      ],
    },
  ]);
});

/** The HISTORY strip, by how many answers it shows. */
const strip = (page: Page, n: number) =>
  page.getByRole("list", { name: t("wordbook.historyAria", { n }) });

async function openWord(page: Page) {
  const row = wordRow(page, WORD.target);

  await expectHydrated(row);
  await row.click();
  await expect(row).toHaveAttribute("aria-expanded", "true");
}

test("an opened word shows HISTORY, WHERE and MIXED UP WITH, and HISTORY follows the Game filter", async ({
  page,
}) => {
  await page.goto("/wordbook");
  await openWord(page);

  await expect(strip(page, 13).getByRole("img")).toHaveCount(13);
  await expect(strip(page, 13).getByRole("img").first()).toHaveAccessibleName(
    new RegExp(
      ` · ${en.modes["matching-pairs"]} · ${en.wordbook.outcomes.correct}$`,
    ),
  );
  await expect(page.getByText(FASTER)).toBeVisible();
  await expect(
    page.getByText(t("wordbook.weakSpot", { way: WORD_STRIKE })),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: en.wordbook.mixedUpWith }),
  ).toBeVisible();
  await expect(wrongAnswer(page, OTHER.target)).toContainText(OTHER.base[0]);

  // Matching pairs only: its three answers and no speed line; WHERE stays.
  await page
    .getByRole("button", { name: new RegExp(`^${en.wordbook.filterButton}`) })
    .click();

  const dialog = page.getByRole("dialog", { name: en.wordbook.filterTitle });

  await dialog
    .getByRole("radiogroup", { name: en.wordbook.gameFilter })
    .getByRole("radio", { name: en.modes["matching-pairs"].toUpperCase() })
    .check();
  await dialog.getByRole("button", { name: en.title.close }).click();
  await openWord(page);

  await expect(strip(page, 3).getByRole("img")).toHaveCount(3);
  await expect(page.getByText(FASTER)).toBeHidden();
  await expect(
    page.getByText(t("wordbook.weakSpot", { way: WORD_STRIKE })),
  ).toBeVisible();
});
