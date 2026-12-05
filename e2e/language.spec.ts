import { test as base } from "@playwright/test";
import { expect } from "@playwright/test";

import { en } from "../src/i18n/en";

/** A first visit: no language picked yet, so no guest fixture. */
const test = base;

test("a first visit picks a language, lands on the hub and remembers it", async ({
  page,
}) => {
  const spanish = page.getByRole("radio", { name: /SPANISH/ });
  const single = page.getByRole("link", { name: new RegExp(en.nav.single) });

  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: en.nav.languageHeading }),
  ).toBeVisible();
  await spanish.click();
  await page.getByRole("button", { name: en.nav.continue }).click();

  await expect(single).toBeVisible();
  await expect(page).toHaveURL("/");

  // Remembered: the hub again on the next visit, Spanish picked on the language step.
  await page.reload();
  await expect(single).toBeVisible();
  await page.goto("/language");
  await expect(spanish).toBeChecked();
});
