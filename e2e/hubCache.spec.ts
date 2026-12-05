import { expect, type Page } from "@playwright/test";

import { en } from "../src/i18n/en";
import { ko } from "../src/i18n/ko";
import { test } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";

/**
 * The hub stays in the browser's router cache when the player picks the
 * language they already have (#471): no fallback on the way back.
 */

/** English for Korean speakers: its hub is in Korean, so the new pack shows on the hub itself. */
const OTHER = /한국어 사용자용/;

/**
 * Watches for a render of a page fallback, which a hub loaded again would
 * show: its words are held in place by the `shellText` class (CSS Modules
 * keep the name inside the hashed class).
 */
async function watchFallback(page: Page) {
  await page.evaluate(() => {
    const seen = { fallback: false };

    new MutationObserver(() => {
      seen.fallback ||= document.querySelector("[class*=shellText]") != null;
    }).observe(document.body, { subtree: true, childList: true });
    Object.assign(window, { e2eHubSeen: seen });
  });

  return () =>
    page.evaluate(
      () =>
        (window as unknown as { e2eHubSeen: { fallback: boolean } }).e2eHubSeen
          .fallback,
    );
}

const single = (page: Page) =>
  page.getByRole("link", { name: new RegExp(en.nav.single) });

async function openLanguageStep(page: Page) {
  const logo = page.getByRole("link", { name: /choose another language/ });

  await expectHydrated(logo);
  await logo.click();
  await expect(
    page.getByRole("heading", { name: en.nav.languageHeading }),
  ).toBeVisible();
}

test("the same language keeps the cached hub; another loads the new pack", async ({
  page,
}) => {
  await page.goto("/");
  await expectHydrated(single(page));

  // The same language picked again: the hub the router keeps, no fallback.
  await openLanguageStep(page);
  const continueButton = page.getByRole("button", { name: en.nav.continue });

  await expectHydrated(continueButton);
  const fallbackSeen = await watchFallback(page);

  await continueButton.click();
  await expect(page).toHaveURL("/");
  await expect(single(page)).toBeVisible();

  expect(await fallbackSeen()).toBe(false);

  // Another language: the hub comes back in the new pack.
  await openLanguageStep(page);
  await page.getByRole("radio", { name: OTHER }).click();
  await page.getByRole("button", { name: en.nav.continue }).click();
  await expect(page).toHaveURL("/");
  await expect(
    page.getByRole("link", { name: new RegExp(ko.nav.single) }),
  ).toBeVisible();
});
