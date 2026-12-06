import { expect } from "@playwright/test";

import { en } from "../src/i18n/en";
import { answersTo } from "./fixtures/answers";
import { fastForwardTo, prompt } from "./fixtures/duel";
import { expectHydrated } from "./fixtures/hydration";
import { test } from "./fixtures/signedIn";
import { t } from "./fixtures/text";
import { wordRow, wrongAnswer } from "./fixtures/wordbook";

/**
 * A signed-in player's bot game adds to their word history (#452): a miss
 * against the bot is in the Wordbook once they leave the game.
 */
test("a miss in a bot game goes into the Wordbook", async ({ page }) => {
  const input = page.getByRole("textbox", { name: en.inputLabel });
  const go = page.getByRole("button", { name: en.go });

  // PIP answers late in the fuse, so the player's answer lands first.
  await page.clock.install();
  await page.goto("/versus/bot?bot=pip&game=word-strike&direction=toTarget");
  await fastForwardTo(page, input);
  await expect(go).toBeEnabled();
  await expectHydrated(go);

  const meaning = await prompt(page).innerText();

  await input.fill("zzzz");
  await go.click();
  // Out of the round after a wrong answer.
  await expect(go).toBeDisabled();

  // Leaving the game sends it to word history (the record's server action); the Wordbook reads it once it is in.
  const recorded = page.waitForResponse(
    (r) => "next-action" in r.request().headers(),
  );

  await page.getByRole("link", { name: en.menuAria }).click();
  await recorded;
  await page.goto("/wordbook");

  // Any word with that meaning: the prompt doesn't say which one it asked.
  const word = wordRow(
    page,
    answersTo(meaning).map((target) => `${target} ${meaning}`),
  );

  await expect(word).toContainText(t("wordbook.oneMiss"));
  await word.click();
  await expect(wrongAnswer(page, "zzzz")).toBeVisible();
});
