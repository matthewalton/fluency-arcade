import { expect } from "@playwright/test";

import { RULES } from "../src/config/game";
import { en } from "../src/i18n/en";
import { gameOver, hearts, playToGameOver, startDuel } from "./fixtures/duel";
import { test } from "./fixtures/guest";
import { t } from "./fixtures/text";

test("Gauntlet from START to game over, then START AGAIN", async ({ page }) => {
  await startDuel(page, en.gauntlet.name);
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: t("gauntlet.roundStart", { n: 1 }) }),
  ).toBeVisible();

  // Every round's fuse runs out: no round survived.
  await playToGameOver(page, RULES.startHearts);
  await expect(gameOver(page)).toContainText(t("gauntlet.survived", { n: 0 }));

  await gameOver(page)
    .getByRole("button", { name: en.gauntlet.startAgain })
    .click();
  await expect(gameOver(page)).toBeHidden();
  await expect(hearts(page, RULES.startHearts)).toBeVisible();
});
