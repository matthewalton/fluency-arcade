import { RULES } from "@fluency-arcade/core/config/game";
import { en } from "@fluency-arcade/core/i18n/en";
import { expect, type Page } from "@playwright/test";

import {
  gameOver,
  hearts,
  openCard,
  playToGameOver,
  startDuel,
} from "./fixtures/duel";
import { test } from "./fixtures/guest";
import { t } from "./fixtures/text";

/** Round 1's start band, naming the game the run dealt first. */
const firstBand = (page: Page) =>
  page
    .getByRole("status")
    .filter({ hasText: t("gauntlet.roundStart", { n: 1 }) });

test("Gauntlet from START to game over, with LEADERBOARD, then START AGAIN", async ({
  page,
}) => {
  await startDuel(page, en.gauntlet.name);
  await expect(firstBand(page)).toBeVisible();
  await expect(
    page.getByRole("img", { name: t("gauntlet.roundAria", { n: 1 }) }),
  ).toBeVisible();

  // Every round's fuse runs out: no round survived.
  await playToGameOver(page, RULES.startHearts);
  await expect(gameOver(page)).toContainText(t("gauntlet.survived", { n: 0 }));
  await expect(
    gameOver(page).getByRole("link", { name: en.nav.leaderboard }),
  ).toHaveAttribute("href", "/leaderboard");

  await gameOver(page)
    .getByRole("button", { name: en.gauntlet.startAgain })
    .click();
  await expect(gameOver(page)).toBeHidden();
  await expect(hearts(page, RULES.startHearts)).toBeVisible();
});

test("No answer input before a Gauntlet's first round", async ({ page }) => {
  const input = page.getByRole("textbox", { name: en.inputLabel });
  const start = page.getByRole("button", { name: en.start });

  await openCard(page, en.gauntlet.name, en.title.play);
  await expect(start).toBeVisible();
  await expect(input).toHaveCount(0);

  // The countdown, then the band announcing the first game.
  await start.click();
  await expect(input).toHaveCount(0);
  await expect(firstBand(page)).toBeVisible();
  await expect(input).toHaveCount(0);
});
