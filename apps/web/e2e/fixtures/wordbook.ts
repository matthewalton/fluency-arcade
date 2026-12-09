import type { Label } from "@fluency-arcade/core/features/wordbook/itemLabel";
import { en } from "@fluency-arcade/core/i18n/en";
import type { Page } from "@playwright/test";

import { expectHydrated } from "./hydration";
import { escapeRegExp, t } from "./text";

/** The Wordbook's `<main>`, never the hub's, which can stay in the page hidden (#468). */
const wordbook = (page: Page) =>
  page.getByRole("main").filter({
    has: page.getByRole("searchbox", { name: en.wordbook.search }),
  });

/** A label's group, named by its label. */
export const group = (page: Page, label: Label) =>
  wordbook(page).getByRole("group", {
    name: en.wordbook.labels[label],
    exact: true,
  });

/** A label's group's rows, one per word. */
export const groupRows = (page: Page, label: Label) =>
  group(page, label).getByRole("list").first().getByRole("listitem");

/** A word's row, by how it starts: the target-language word, then its meaning; or any of several starts. */
export const wordRow = (page: Page, start: string | string[]) =>
  wordbook(page).getByRole("button", {
    name: new RegExp(`^(?:${[start].flat().map(escapeRegExp).join("|")}) `),
  });

/**
 * A dot chart in the opened row's BY GAME, by how many answers it shows and
 * a pattern its answers' names match, oldest first ("right in 2.0s, wrong").
 */
export const answersChart = (page: Page, n: number, answers: RegExp) =>
  wordbook(page).getByRole("img", {
    name: new RegExp(
      `^${escapeRegExp(t("wordbook.card.chartAria", { n, answers: "" }))}${answers.source}`,
    ),
  });

/** FOCUS TODAY's PRACTISE N DUE, enabled, over `n` DUE items taking about `min` minutes, none due tomorrow. */
export const duePractise = (page: Page, n: number, min = 1) =>
  wordbook(page).getByRole("link", {
    name: t("wordbook.focus.practiseDueAria", { n, min, tomorrow: 0 }),
  });

/**
 * Waits until the Wordbook's list has hydrated, so the search, filters and
 * boards take a tap. The player has words.
 */
export async function wordbookReady(page: Page) {
  await expectHydrated(
    wordbook(page).getByRole("searchbox", { name: en.wordbook.search }),
  );
}

/** Opens the Wordbook and waits until it has hydrated. The player has words. */
export async function openWordbook(page: Page, path = "/wordbook") {
  await page.goto(path);
  await wordbookReady(page);
}
