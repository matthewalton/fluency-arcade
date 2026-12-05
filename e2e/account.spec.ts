import { expect, type Page } from "@playwright/test";
import { eq } from "drizzle-orm";

import { PROVIDERS } from "../src/features/account/providers";
import { en } from "../src/i18n/en";
import * as schema from "../src/server/schema";
import { PLAYER_NAME, signIn, test, testDb } from "./fixtures/signedIn";
import { t } from "./fixtures/text";

/**
 * How long signing out or deleting the account may take to reach the guest
 * view: one call to Better Auth, then the page rendered again, which a busy
 * CI runner can take several seconds over.
 */
const AUTH_ROUND_TRIP_MS = 15_000;

/** The top bar's account chip, which opens the account menu. */
const accountChip = (page: Page) =>
  page.getByRole("button", {
    name: t("account.accountAria", { name: PLAYER_NAME }),
  });

/** A guest's SIGN IN in the top bar. */
const signInButton = (page: Page) =>
  page.getByRole("button", { name: en.account.signInAria, exact: true });

async function openAccountMenu(page: Page) {
  await accountChip(page).click();

  return page.getByRole("menu");
}

test("signing out returns to the guest view, with the providers to sign in again", async ({
  page,
}) => {
  await page.goto("/");
  await expect(signInButton(page)).toBeHidden();

  const menu = await openAccountMenu(page);

  await expect(menu.getByText(PLAYER_NAME.toUpperCase())).toBeVisible();
  await menu.getByRole("menuitem", { name: en.account.signOut }).click();
  await expect(signInButton(page)).toBeVisible({ timeout: AUTH_ROUND_TRIP_MS });
  await expect(accountChip(page)).toBeHidden();

  await page.reload();
  await signInButton(page).click();

  // The providers are listed, never clicked: no test reaches a real provider.
  const dialog = page.getByRole("dialog", { name: en.account.panelTitle });

  for (const provider of PROVIDERS) {
    await expect(
      dialog.getByRole("button", {
        name: t("account.continueWith", {
          provider: en.account.providers[provider],
        }),
      }),
    ).toBeVisible();
  }
});

test("deleting the account removes it", async ({
  page,
  context,
  baseURL,
  signedIn,
}) => {
  await page.goto("/");
  await (
    await openAccountMenu(page)
  )
    .getByRole("menuitem", { name: en.account.delete.menuItem })
    .click();
  await page
    .getByRole("dialog", { name: en.account.delete.title })
    .getByRole("button", { name: en.account.delete.confirm })
    .click();
  await expect(signInButton(page)).toBeVisible({ timeout: AUTH_ROUND_TRIP_MS });
  await expect
    .poll(() => testDb.$count(schema.user, eq(schema.user.id, signedIn.id)))
    .toBe(0);

  // The deleted session's cookie no longer signs anyone in.
  await signIn(context, baseURL ?? "", signedIn.token);
  await page.reload();
  await expect(signInButton(page)).toBeVisible();
});
