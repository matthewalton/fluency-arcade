import { expect, type Page } from "@playwright/test";

import { PACK_COOKIE } from "../src/features/language/packCookie";
import { en } from "../src/i18n/en";
import { test } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";

/** Another pack learned from English, so the hub's words stay in English. */
const OTHER = "fr-en";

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

/**
 * The language already chosen goes back to the hub the browser's router
 * keeps (#471); another language sets the pack cookie and opens its hub.
 */
test("the same language keeps the cached hub; another opens the new pack", async ({
  page,
}) => {
  await page.goto("/");
  await expectHydrated(single(page));
  await openLanguageStep(page);
  const continueButton = page.getByRole("button", { name: en.nav.continue });

  await expectHydrated(continueButton);

  // Requests for the hub's page data (RSC), prefetches aside.
  const hubLoads: string[] = [];

  page.on("request", (r) => {
    const headers = r.headers();

    if (
      new URL(r.url()).pathname === "/" &&
      "rsc" in headers &&
      !("next-router-prefetch" in headers)
    ) {
      hubLoads.push(r.url());
    }
  });
  await continueButton.click();
  await expect(page).toHaveURL("/");
  await expect(single(page)).toBeVisible();
  expect(hubLoads).toEqual([]);

  await openLanguageStep(page);
  await page.getByRole("radio", { name: /FRENCH/ }).click();
  const choice = page.waitForResponse(
    async (r) =>
      (await r.headerValue("set-cookie"))?.includes(PACK_COOKIE) === true,
  );

  await page.getByRole("button", { name: en.nav.continue }).click();
  expect(await (await choice).headerValue("set-cookie")).toContain(
    `${PACK_COOKIE}=${OTHER}`,
  );
  await expect(page).toHaveURL("/");
  await expect(single(page)).toBeVisible();
});
