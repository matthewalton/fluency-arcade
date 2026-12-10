import { en } from "@fluency-arcade/core/i18n/en";
import { listPacks } from "@fluency-arcade/core/packs/index";
import { expect, test } from "@playwright/test";

import { PACK_COOKIE } from "../src/features/language/packCookie";
import { learnPath } from "../src/features/learn/learnPage";

/**
 * Each language's public page, on a first visit (no language picked yet):
 * it shows the language, and PLAY picks its pack and opens the hub.
 */
for (const pack of listPacks()) {
  test(`the ${pack.target.name} page leads into play`, async ({ page }) => {
    await page.goto(learnPath(pack.target.name));
    await expect(
      page.getByRole("heading", { level: 1, name: pack.target.nativeName }),
    ).toBeVisible();
    await expect(
      page.getByRole("img", { name: /^\d+ words$/ }).first(),
    ).toBeVisible();
    const choice = page.waitForResponse(
      async (r) =>
        (await r.headerValue("set-cookie"))?.includes(
          `${PACK_COOKIE}=${pack.id}`,
        ) === true,
    );

    // A form, so it works before hydration too.
    await page.getByRole("button", { name: en.learn.play }).first().click();
    await choice;
    await expect(page).toHaveURL("/");
    await expect(
      page.getByRole("link", { name: new RegExp(en.nav.single) }),
    ).toBeVisible();
  });
}
