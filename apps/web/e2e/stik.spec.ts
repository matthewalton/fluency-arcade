import { en } from "@fluency-arcade/core/i18n/en";
import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";

import { targetFor } from "./fixtures/answers";
import { band, prompt, startDuel } from "./fixtures/duel";
import { test } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";

/**
 * A click on Stik plays a random reaction (#626), and in a duel leaves the
 * answer box with focus and gives way to the game's reactions.
 */

/**
 * The Stik on screen, by the pose he shows (he's hidden from screen readers);
 * the router keeps the pages before it, hidden, with their own Stik.
 */
const stik = (page: Page) =>
  page.locator("[data-pose]").filter({ visible: true });

/** A tap's reaction: any pose but idle and wait. */
const REACTION = /^(wave|cheer|right|shrug|dizzy|miss)$/;

test("a click on the hub's Stik plays a reaction, a new one each time", async ({
  page,
}) => {
  // Every random pick takes the last choice, so the reactions are known:
  // miss, then dizzy, as the same one never plays twice in a row.
  await page.addInitScript(() => {
    Math.random = () => 0.99;
  });
  await page.goto("/");
  const hubStik = stik(page);

  // The coach's tip typed out, so his own pose stays put.
  await expect(page.locator('[data-phase="done"]')).toBeVisible();
  await expectHydrated(hubStik);
  await hubStik.click();
  await expect(hubStik).toHaveAttribute("data-pose", "miss");
  await hubStik.click();
  await expect(hubStik).toHaveAttribute("data-pose", "dizzy");
});

test("a click on Stik mid-duel keeps the answer box's focus, and a right answer's reaction replaces his", async ({
  page,
}) => {
  const input = page.getByRole("textbox", { name: en.inputLabel });

  await startDuel(page, en.modes["word-strike"]);
  await expect(input).toBeEnabled();
  await expect(input).toBeFocused();
  const answer = targetFor(await prompt(page).innerText());

  await input.pressSequentially(answer.slice(0, 1));
  await stik(page).click();
  await expect(stik(page)).toHaveAttribute("data-pose", REACTION);
  await expect(input).toBeFocused();

  // Typed straight on, without clicking back into the box.
  await page.keyboard.type(answer.slice(1));
  await expect(input).toHaveValue(answer);
  await page.keyboard.press("Enter");
  await expect(band(page, en.correct)).toBeVisible();
  await expect(stik(page)).toHaveAttribute("data-pose", "right");
});

test("a click on Stik in the WORDBIES door plays a reaction and stays on the page", async ({
  page,
}) => {
  await page.goto("/single-player");
  const doorStik = stik(page);

  await expectHydrated(doorStik);
  await doorStik.click();
  await expect(doorStik).toHaveAttribute("data-pose", REACTION);
  await expect(page).toHaveURL("/single-player");
});
