import { expect, type Page } from "@playwright/test";

import { en } from "../../src/i18n/en";

/** The open Wordbook tab's rows, one per word. */
export const wordRows = (page: Page) =>
  page.getByRole("tabpanel").getByRole("list").first().getByRole("listitem");

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

/** A word's row, by how it starts: the target-language word, then its meaning; or any of several starts. */
export const wordRow = (page: Page, start: string | string[]) =>
  page.getByRole("tabpanel").getByRole("button", {
    name: new RegExp(`^(?:${[start].flat().map(escaped).join("|")}) `),
  });

/** One of the opened row's wrong answers. */
export const wrongAnswer = (page: Page, given: string) =>
  page
    .getByRole("tabpanel")
    .getByRole("listitem")
    .filter({ hasText: new RegExp(`^${escaped(given)}`) });

/**
 * Opens the Wordbook and waits until PRACTISE MISSED WORDS is enabled: the
 * page has hydrated and read its counts, so the order and filters take a
 * change. The player has missed words.
 */
export async function openWordbook(page: Page, path = "/wordbook") {
  await page.goto(path);
  await expect(
    page.getByRole("button", { name: en.practice.button }),
  ).toBeEnabled();
}
