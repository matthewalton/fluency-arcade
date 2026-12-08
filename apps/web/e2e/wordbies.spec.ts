import { WORDBIES } from "@fluency-arcade/core/config/game";
import { en } from "@fluency-arcade/core/i18n/en";
import { expect, type Page } from "@playwright/test";

import { targetFor } from "./fixtures/answers";
import { fastForwardTo, gameOver, hearts } from "./fixtures/duel";
import { test } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";
import { t } from "./fixtures/text";

/** The hub's SINGLE PLAYER, to the doors page. */
async function toDoors(page: Page) {
  const single = page.getByRole("link", { name: new RegExp(en.nav.single) });

  await page.goto("/");
  await expectHydrated(single);
  await single.click();
  await expect(page).toHaveURL("/single-player");
}

/** The Wordbies walking at Stik, in the order they set off. */
const walkers = (page: Page) =>
  page.getByRole("list", { name: en.wordbies.sceneAria }).getByRole("listitem");

test("Doors to Wordbies: a knockout, then game over with what got through and what was knocked out", async ({
  page,
}) => {
  await toDoors(page);
  await page.getByRole("link", { name: new RegExp(en.wordbies.name) }).click();
  await expect(page).toHaveURL("/wordbies");

  const start = page.getByRole("button", { name: en.start });

  await expectHydrated(start);
  await start.click();

  // The countdown, then the first Wordbie sets off with its word.
  const first = walkers(page).first();

  await fastForwardTo(page, first);
  const input = page.getByRole("textbox", { name: en.inputLabel });
  const prompt = await first.innerText();

  await input.fill(targetFor(prompt));
  await input.press("Enter");
  await expect(page.getByLabel(`${en.score} 1`)).toBeVisible();
  await expect(input).toHaveValue("");

  // A wrong answer locks the input (LOCKED shows for the stun, in CSS); no heart breaks.
  await input.fill("zzz");
  await input.press("Enter");
  await expect(page.getByText(en.wordbies.locked)).toBeAttached();
  await expect(hearts(page, WORDBIES.hearts)).toBeVisible();

  // The rest walk all the way to Stik, a heart each, until none are left.
  await fastForwardTo(page, gameOver(page));
  await expect(gameOver(page)).toContainText(
    t("wordbies.gotThrough", { n: WORDBIES.hearts }),
  );
  await expect(gameOver(page)).toContainText(
    t("wordbies.result", { score: "0001", wave: 1 }),
  );

  // KNOCKED OUT is folded under GOT THROUGH until the player opens it.
  const row = gameOver(page)
    .getByRole("group")
    .getByRole("listitem")
    .filter({ hasText: prompt });

  await expect(row).toBeHidden();
  await gameOver(page)
    .getByText(t("wordbies.knockedOut", { n: 1 }))
    .click();
  await expect(row).toBeVisible();
});

test("MINIGAMES opens the minigames area, whose BACK returns to the doors", async ({
  page,
}) => {
  await toDoors(page);
  await page
    .getByRole("link", { name: new RegExp(en.singlePlayer.minigames) })
    .click();
  await expect(page).toHaveURL("/play");

  const back = page.getByRole("link", { name: en.nav.backAria, exact: true });

  await expectHydrated(back);
  await back.click();
  await expect(page).toHaveURL("/single-player");
});
