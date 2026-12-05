import { expect, type Locator, type Page } from "@playwright/test";

import { RULES } from "../../src/config/game";
import { en } from "../../src/i18n/en";
import { t } from "./text";

/**
 * Waits for the carousel to stop sliding to `card`. It slides in CSS steps, so
 * Playwright can take it as still between two steps and press PLAY there,
 * and the next step moves PLAY away before the release (#433).
 */
async function expectStill(page: Page, name: string) {
  const card = page.getByRole("region", { name });

  await expect
    .poll(() =>
      card.evaluate(
        (el) =>
          document
            .getAnimations()
            .filter(
              (a) =>
                a instanceof CSSTransition &&
                a.transitionProperty === "transform" &&
                a.effect instanceof KeyframeEffect &&
                a.effect.target?.contains(el) === true,
            ).length,
      ),
    )
    .toBe(0);
}

/**
 * Goes from the hub to Single player, opens a minigame's or Gauntlet's card
 * and presses its
 * button, up to the duel's START. A desktop picks it from the list; a phone
 * slides the carousel to it, again until it takes, since a tap before
 * hydration does nothing.
 */
export async function openCard(page: Page, name: string, button: string) {
  const card = page.getByRole("region", { name });
  const choose = page
    .getByRole("button", { name: t("title.choose", { name }) })
    .or(page.getByRole("button", { name: name.toUpperCase(), exact: true }));

  // From the hub, as a player gets there.
  await page.goto("/");
  await page.getByRole("link", { name: new RegExp(en.nav.single) }).click();
  await expect(page).toHaveURL("/play");
  await expect(async () => {
    if (!(await card.isVisible())) {
      await choose.dispatchEvent("click", undefined, { timeout: 1000 });
    }

    await expect(card).toBeVisible({ timeout: 1000 });
  }).toPass();
  await expectStill(page, name);
  await card.getByRole("button", { name: button }).click();
}

/** Opens a minigame and starts a duel, up to its first round. */
export async function startDuel(page: Page, name: string) {
  await openCard(page, name, en.title.play);
  await page.getByRole("button", { name: en.start }).click();
}

/** The player's hearts, showing `n` left. */
export const hearts = (page: Page, n: number) =>
  page.getByRole("img", {
    name: t("heartsAria", { who: en.you, n, max: RULES.startHearts }),
  });

/** The stage bar at stage 1, showing `n` right answers (each one breaks a rival heart). */
export const stageBar = (page: Page, n: number) =>
  page.getByRole("meter", {
    name: t("stageProgressAria", { stage: 1, n, max: RULES.startHearts }),
  });

/** The band after an answer: CORRECT, or THE ANSWER WAS with the answer. */
export const band = (page: Page, label: string) =>
  page.getByRole("status").filter({ hasText: label });

/**
 * Moves the clock on a second at a time until `state` shows, so no test waits
 * for a fuse or a timer in real time.
 */
export async function fastForwardTo(page: Page, state: Locator) {
  await expect(async () => {
    await page.clock.fastForward(1000);
    await expect(state).toBeVisible({ timeout: 100 });
  }).toPass({ intervals: [0], timeout: 20_000 });
}

/** Lets the fuse run out until only `left` hearts remain. */
export const runOutFuse = (page: Page, left: number) =>
  fastForwardTo(page, hearts(page, left));

/** Game over, with its START. */
export const gameOver = (page: Page) =>
  page.getByRole("status").filter({ hasText: en.gameOver });

/** Runs the fuse out on every heart left, up to game over. */
export async function playToGameOver(page: Page, heartsLeft: number) {
  for (let left = heartsLeft - 1; left >= 0; left--) {
    await runOutFuse(page, left);
  }

  await expect(gameOver(page)).toBeVisible();
}

/** START at game over plays a new duel with every heart back. */
export async function startAgain(page: Page) {
  await gameOver(page).getByRole("button", { name: en.start }).click();
  await expect(gameOver(page)).toBeHidden();
  await expect(hearts(page, RULES.startHearts)).toBeVisible();
}
