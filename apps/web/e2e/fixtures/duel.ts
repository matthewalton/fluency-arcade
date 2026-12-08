import { RULES } from "@fluency-arcade/core/config/game";
import { en } from "@fluency-arcade/core/i18n/en";
import { expect, type Locator, type Page } from "@playwright/test";

import { expectHydrated } from "./hydration";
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
 * Brings the card named `name` to the front of Single player. A desktop picks it from the
 * list. A phone moves the carousel on until the card is in front: players
 * swipe, and its previous and next buttons are there for screen readers, so
 * they are pressed from the keyboard.
 */
async function bringToFront(page: Page, name: string, choose: Locator) {
  const card = page.getByRole("region", { name });
  const next = page.getByRole("button", { name: en.title.next });
  const pager = page.getByRole("img", {
    name: new RegExp(t("title.pageOf", { n: "\\d+", total: "\\d+" })),
  });

  if (await card.isVisible()) {
    return;
  }

  if (!(await next.isVisible())) {
    await expectHydrated(choose);
    await choose.click();

    return;
  }

  // A card before the one in front peeks in from the left.
  const before = ((await choose.boundingBox())?.x ?? 0) < 0;
  const step = before
    ? page.getByRole("button", { name: en.title.previous })
    : next;

  await expectHydrated(step);
  // The pager's last number is how many cards there are: never more presses.
  const total = Number(
    /(\d+)\D*$/.exec((await pager.getAttribute("aria-label")) ?? "")?.[1],
  );

  for (let pressed = 0; !(await card.isVisible()); pressed++) {
    if (!(pressed < total)) {
      throw new Error(`No card on the carousel is named "${name}"`);
    }

    const at = (await pager.getAttribute("aria-label")) ?? "";

    await step.press("Enter");
    await expect(pager).not.toHaveAttribute("aria-label", at);
  }
}

/**
 * Opens a minigame's or Gauntlet's card in the minigames area and presses its
 * button (or link: Gauntlet's LEADERBOARD), up to the duel's START, from the
 * hub through the Single player doors page, as a player gets there.
 */
export async function openCard(page: Page, name: string, button: string) {
  await page.goto("/");
  await openCardFromHub(page, name, button);
}

/** `openCard` from the hub already on screen, so the browser's router keeps the pages it holds. */
export async function openCardFromHub(
  page: Page,
  name: string,
  button: string,
) {
  const card = page.getByRole("region", { name });
  const single = page.getByRole("link", { name: new RegExp(en.nav.single) });
  const choose = page
    .getByRole("button", { name: t("title.choose", { name }) })
    .or(page.getByRole("button", { name: name.toUpperCase(), exact: true }));
  const press = card
    .getByRole("button", { name: button })
    .or(card.getByRole("link", { name: button }));

  const minigames = page.getByRole("link", {
    name: new RegExp(en.singlePlayer.minigames),
  });

  await expectHydrated(single);
  await single.click();
  await expect(page).toHaveURL("/single-player");
  await expectHydrated(minigames);
  await minigames.click();
  await expect(page).toHaveURL("/play");
  // The skeleton has the cards' names but not the carousel's NEXT, so a phone
  // would read it as the desktop list: wait for the page to replace it.
  await expect(
    page.getByRole("status").filter({ hasText: en.nav.loading }),
  ).toHaveCount(0);
  await expect(card.or(choose).first()).toBeVisible();
  await bringToFront(page, name, choose);
  await expect(card).toBeVisible();
  await expectStill(page, name);
  await expectHydrated(press);
  await press.click();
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

/** The round's prompt: the first paragraph on the board. */
export const prompt = (page: Page) =>
  page.getByRole("main").getByRole("paragraph").first();
