import { en } from "@fluency-arcade/core/i18n/en";
import { expect, type Locator, type Page } from "@playwright/test";

import { test } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";

/**
 * The daily challenge, the Wordbook and Study keep an account's history
 * (ADR 0008), and Versus and Arena are for accounts only (#519, #418): a
 * guest's MULTIPLAYER and DAILY cards are locked, and the Wordbook asks a guest to sign in. Playing
 * them signed in is covered by the account journeys and the Versus tests.
 */

const signInDialog = (page: Page) =>
  page.getByRole("dialog", { name: en.account.panelTitle });

/** A guest's locked hub card, announced as a link that is unavailable. */
const lockedCard = (page: Page, name: string) =>
  page.getByRole("link", { name: `${name} ${en.nav.guestLine}` });

/** `button` opens the sign-in dialog, and KEEP PLAYING AS A GUEST closes it. */
async function expectSignInOffer(page: Page, button: Locator) {
  await expectHydrated(button);
  await button.click();
  await expect(signInDialog(page)).toBeVisible();
  await signInDialog(page)
    .getByRole("button", { name: en.account.keepGuest })
    .click();
  await expect(signInDialog(page)).toBeHidden();
}

test("a guest's MULTIPLAYER and DAILY cards are locked, and M opens nothing", async ({
  page,
}) => {
  await page.goto("/");

  for (const name of [en.nav.multiplayer, en.daily.tag]) {
    const card = lockedCard(page, name);

    await expectHydrated(card);
    await expect(card).toBeDisabled();
    await expect(card).not.toHaveAttribute("href");
    await card.click({ force: true });
  }

  await page.keyboard.press("m");
  await expect(signInDialog(page)).toBeHidden();
  await expect(page).toHaveURL("/");
});

test("Multiplayer, Versus, Arena and their links send a guest back to the hub", async ({
  page,
}) => {
  const multiplayer = lockedCard(page, en.nav.multiplayer);

  for (const path of [
    "/multiplayer",
    "/versus",
    "/versus/BKTR",
    "/arena",
    "/arena/00000000-0000-4000-8000-000000000000",
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL("/");
    await expect(multiplayer).toBeVisible();
  }
});

const wordbookPrompt = (page: Page) =>
  page.getByRole("main").getByText(en.wordbook.guestTitle);

test("the daily challenge sends a guest back to the hub", async ({ page }) => {
  await page.goto("/daily");
  await expect(page).toHaveURL("/");
  await expect(lockedCard(page, en.daily.tag)).toBeVisible();
});

test("STUDY opens the Wordbook, which asks a guest to sign in", async ({
  page,
}) => {
  const study = page.getByRole("link", { name: new RegExp(en.nav.study) });

  await page.goto("/");
  await expectHydrated(study);
  await study.click();
  await expect(page).toHaveURL("/wordbook");
  await expect(wordbookPrompt(page)).toBeVisible();
  await expectSignInOffer(
    page,
    page.getByRole("main").getByRole("button", { name: en.account.signIn }),
  );
});

test("the old Study address opens the Wordbook", async ({ page }) => {
  await page.goto("/study");
  await expect(page).toHaveURL("/wordbook");
  await expect(wordbookPrompt(page)).toBeVisible();
});
