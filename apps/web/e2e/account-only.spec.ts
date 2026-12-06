import { en } from "@fluency-arcade/core/i18n/en";
import { expect, type Locator, type Page } from "@playwright/test";

import { test } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";

/**
 * The daily challenge, the Wordbook and Study keep an account's history
 * (ADR 0008), and Versus is for accounts only (#519), so a guest is asked to
 * sign in there. Playing them signed in is covered by the account journeys
 * and the Versus tests.
 */

const signInDialog = (page: Page) =>
  page.getByRole("dialog", { name: en.account.panelTitle });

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

test("the hub's VERSUS card, and its V key, ask a guest to sign in", async ({
  page,
}) => {
  const versus = page.getByRole("button", {
    name: `${en.nav.versus} ${en.nav.versusGuestLine}`,
  });

  await page.goto("/");
  await expectSignInOffer(page, versus);
  await page.keyboard.press("v");
  await expect(signInDialog(page)).toBeVisible();
  await expect(page).toHaveURL("/");
});

test("Versus and a room link send a guest back to the hub", async ({
  page,
}) => {
  const versus = page.getByRole("button", {
    name: `${en.nav.versus} ${en.nav.versusGuestLine}`,
  });

  await page.goto("/versus");
  await expect(page).toHaveURL("/");
  await expect(versus).toBeVisible();

  await page.goto("/versus/BKTR");
  await expect(page).toHaveURL("/");
  await expect(versus).toBeVisible();
});

const wordbookPrompt = (page: Page) =>
  page.getByRole("main").getByText(en.wordbook.guestTitle);

test("the hub's DAILY card asks a guest to sign in", async ({ page }) => {
  await page.goto("/");
  await expectSignInOffer(
    page,
    page.getByRole("button", {
      name: `${en.daily.tag} ${en.daily.guestLine}`,
    }),
  );
});

test("the daily challenge sends a guest back to the hub", async ({ page }) => {
  await page.goto("/daily");
  await expect(page).toHaveURL("/");
  await expect(
    page.getByRole("button", {
      name: `${en.daily.tag} ${en.daily.guestLine}`,
    }),
  ).toBeVisible();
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
