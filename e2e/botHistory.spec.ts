import { expect, type Page } from "@playwright/test";

import { en } from "../src/i18n/en";
import { answersTo } from "./fixtures/answers";
import { fastForwardTo, prompt } from "./fixtures/duel";
import { expectHydrated } from "./fixtures/hydration";
import { PLAYER_NAME, test } from "./fixtures/signedIn";
import { t } from "./fixtures/text";
import { wordRow, wrongAnswer } from "./fixtures/wordbook";

/**
 * Plays one round of a Word Strike game against PIP, answered "zzzz", then
 * leaves by MENU once the game is recorded. Gives the meaning the round asked.
 */
async function missOneRoundAndLeave(page: Page): Promise<string> {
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

  // Leaving the game sends it to word history (the record's server action).
  const recorded = page.waitForResponse(
    (r) => "next-action" in r.request().headers(),
  );

  await page.getByRole("link", { name: en.menuAria }).click();
  await recorded;

  return meaning;
}

/** The account menu's VERSUS RECORD dialog, opened from the hub the page is on. */
async function openVersusRecord(page: Page) {
  await page
    .getByRole("button", {
      name: t("account.accountAria", { name: PLAYER_NAME }),
    })
    .click();
  await page.getByRole("menuitem", { name: en.versusRecord.title }).click();

  return page.getByRole("dialog", { name: en.versusRecord.title });
}

/**
 * A signed-in player's bot game adds to their word history (#452): a miss
 * against the bot is in the Wordbook once they leave the game.
 */
test("a miss in a bot game goes into the Wordbook", async ({ page }) => {
  const meaning = await missOneRoundAndLeave(page);

  // The Wordbook reads the game once it is in.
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

/**
 * Bot games count in the versus record's VS BOTS section (#451): a bot game
 * left mid-match is a loss against that bot, while the record against
 * people stays empty.
 */
test("a bot game left mid-match is a loss in VS BOTS", async ({ page }) => {
  // A game and two reads of the record: longer than one step on phone WebKit.
  test.slow();

  await page.goto("/");

  const before = await openVersusRecord(page);
  const vsBots = before.getByRole("region", { name: en.versusRecord.vsBots });

  await expect(vsBots).toContainText(en.versusRecord.vsBotsNone);

  await missOneRoundAndLeave(page);
  // MENU leads back to the hub.
  await expect(page).toHaveURL("/");

  const after = await openVersusRecord(page);
  const record = after.getByRole("region", { name: en.versusRecord.vsBots });

  await expect(after).toContainText(en.versusRecord.empty);
  // PLAYED, WON, LOST: no draw and too few games for a win rate.
  await expect(record.getByRole("definition")).toHaveText(["1", "0", "1"]);

  const pip = record.getByRole("listitem");

  await expect(pip).toContainText("PIP");
  await expect(pip).toContainText(
    t("versusRecord.wonLost", { won: 0, lost: 1 }),
  );
});
