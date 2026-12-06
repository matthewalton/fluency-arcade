import { en } from "@fluency-arcade/core/i18n/en";
import { expect, type Locator, type Page } from "@playwright/test";

import { test } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";

/**
 * The daily challenge, the Wordbook and Study keep an account's history
 * (ADR 0008), so a guest is asked to sign in there. Playing them signed in
 * is covered by the account journeys.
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

const wordbookPrompt = (page: Page) =>
  page.getByRole("main").getByText(en.wordbook.guestTitle);

test("the hub's DAILY card asks a guest to sign in", async ({ page }) => {
  await page.goto("/");
  await expectSignInOffer(
    page,
    page.getByRole("button", { name: new RegExp(en.daily.guestLine) }),
  );
});

test("the daily challenge sends a guest back to the hub", async ({ page }) => {
  await page.goto("/daily");
  await expect(page).toHaveURL("/");
  await expect(
    page.getByRole("button", { name: new RegExp(en.daily.guestLine) }),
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
