import { en } from "@fluency-arcade/core/i18n/en";
import type { Page } from "@playwright/test";

import { expectHydrated } from "./hydration";

/** A guest's top bar corner: SIGN IN, or on a phone the one button whose menu holds SIGN IN. */
export const signInButton = (page: Page) =>
  page
    .getByRole("button", { name: en.account.signInAria, exact: true })
    .or(page.getByRole("button", { name: en.account.guestMenuAria }));

/**
 * Opens sign-in from the top bar; on a phone, through the corner's menu,
 * whose button opens nothing until the page has hydrated.
 */
export async function openSignIn(page: Page, isMobile: boolean) {
  await expectHydrated(signInButton(page));
  await signInButton(page).click();

  if (isMobile) {
    await page.getByRole("menuitem", { name: en.account.signIn }).click();
  }
}
