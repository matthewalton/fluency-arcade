import type { Label } from "@fluency-arcade/core/features/wordbook/itemLabel";
import { en } from "@fluency-arcade/core/i18n/en";
import { expect, type Page } from "@playwright/test";

import { expectHydrated } from "./hydration";
import { escapeRegExp } from "./text";

/** The Wordbook's `<main>`, never the hub's, which can stay in the page hidden (#468). */
const wordbook = (page: Page) =>
  page.getByRole("main").filter({
    has: page.getByRole("searchbox", { name: en.wordbook.search }),
  });

/** A label's group (a `<details>`), by its header's name. */
export const group = (page: Page, label: Label) =>
  wordbook(page)
    .getByRole("group")
    .filter({
      has: page.getByRole("heading", {
        name: en.wordbook.labels[label],
        exact: true,
      }),
    });

/** A label's group's rows, one per word. */
export const groupRows = (page: Page, label: Label) =>
  group(page, label).getByRole("list").first().getByRole("listitem");

/** A word's row, by how it starts: the target-language word, then its meaning; or any of several starts. */
export const wordRow = (page: Page, start: string | string[]) =>
  wordbook(page).getByRole("button", {
    name: new RegExp(`^(?:${[start].flat().map(escapeRegExp).join("|")}) `),
  });

/** One of the opened row's wrong answers. */
export const wrongAnswer = (page: Page, given: string) =>
  wordbook(page)
    .getByRole("listitem")
    .filter({ hasText: new RegExp(`^${escapeRegExp(given)}`) });

/**
 * The Wordbook's PRACTISE MISSED WORDS, never the hub coach's button of the
 * same name: right after STUDY the hub is still on screen, then it is kept,
 * hidden, in the page (#468).
 */
export const practiseButton = (page: Page) =>
  wordbook(page).getByRole("button", { name: en.practice.button });

/**
 * Opens the Wordbook and waits until PRACTISE MISSED WORDS has hydrated, so
 * the search and filters take a change. The player has missed words.
 */
export async function openWordbook(page: Page, path = "/wordbook") {
  await page.goto(path);
  await expect(practiseButton(page)).toBeEnabled();
  await expectHydrated(practiseButton(page));
}
