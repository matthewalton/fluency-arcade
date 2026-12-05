import { test as base } from "@playwright/test";
import { expect } from "@playwright/test";

import { PACK_COOKIE } from "../src/features/language/packCookie";
import { en } from "../src/i18n/en";
import { PACK } from "./fixtures/guest";

/** A first visit: no language picked yet, so no guest fixture. */
const test = base;

test("a first visit picks a language, lands on the hub and remembers it", async ({
  page,
  context,
  baseURL,
}) => {
  const spanish = page.getByRole("radio", { name: /SPANISH/ });
  const single = page.getByRole("link", { name: new RegExp(en.nav.single) });

  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: en.nav.languageHeading }),
  ).toBeVisible();
  // Again until it takes: a tap before hydration does nothing.
  await expect(async () => {
    await spanish.click();
    await expect(spanish).toBeChecked({ timeout: 1000 });
  }).toPass();
  const choice = page.waitForResponse(
    async (r) =>
      (await r.headerValue("set-cookie"))?.includes(PACK_COOKIE) === true,
  );

  await page.getByRole("button", { name: en.nav.continue }).click();
  // The choice is kept in the pack cookie.
  const cookie = (await (await choice).headerValue("set-cookie")) ?? "";

  expect(cookie).toContain(`${PACK_COOKIE}=${PACK}`);
  await expect(single).toBeVisible();
  await expect(page).toHaveURL("/");

  // WebKit drops a Secure cookie over http://localhost, where the tests run
  // (players are on https), so it gets the cookie the server sent.
  if (!(await context.cookies()).some((c) => c.name === PACK_COOKIE)) {
    await context.addCookies([
      { name: PACK_COOKIE, value: PACK, url: baseURL },
    ]);
  }

  // Remembered: the hub again on the next visit, Spanish picked on the language step.
  await page.reload();
  await expect(single).toBeVisible();
  await page.goto("/language");
  await expect(spanish).toBeChecked();
});
