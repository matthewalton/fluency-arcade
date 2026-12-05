import { expect, type Page } from "@playwright/test";

import { DAILY_ITEMS } from "../src/config/game";
import { en } from "../src/i18n/en";
import { meaningsOf } from "./fixtures/answers";
import { gameOver, prompt } from "./fixtures/duel";
import { newSession, signIn, test } from "./fixtures/signedIn";
import { t } from "./fixtures/text";

/** The hub's DAILY card once today's is done: the streak and the wait for the next one. */
const doneCard = (page: Page) =>
  page.getByText(
    new RegExp(`^${t("daily.next", { streak: en.daily.streakOne, time: "" })}`),
  );

test("the daily, played to the end, is kept for the account", async ({
  page,
  context,
  baseURL,
  signedIn,
}) => {
  // Ten rounds, then three page loads.
  test.slow();
  const input = page.getByRole("textbox", { name: en.inputLabel });
  const go = page.getByRole("button", { name: en.go });

  await page.goto("/");
  await page
    .getByRole("link", { name: new RegExp(`^${en.daily.tag}`) })
    .click();
  await page.getByRole("button", { name: en.start }).click();

  // Every item answered right. The answer that clears a stage shows no
  // CORRECT band, so each round waits for the next item instead.
  let asked = "";

  for (let round = 0; round < DAILY_ITEMS; round++) {
    await expect(go).toBeEnabled();
    await expect(prompt(page)).not.toHaveText(asked);
    asked = await prompt(page).innerText();
    await input.fill(meaningsOf(asked)[0]);
    await go.click();
  }

  await expect(gameOver(page)).toContainText(t("daily.streakNow", { n: 1 }));

  // Reopening it goes back to the hub, where the card shows it done.
  await page.goto("/daily");
  await expect(page).toHaveURL("/");
  await expect(doneCard(page)).toBeVisible();

  // Another session of the same player sees it done too.
  await context.clearCookies({ name: /better-auth/ });
  await signIn(context, baseURL ?? "", await newSession(signedIn.id));
  await page.reload();
  await expect(doneCard(page)).toBeVisible();
});
