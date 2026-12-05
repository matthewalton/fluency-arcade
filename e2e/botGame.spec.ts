import { expect, test } from "@playwright/test";

import { BOTS } from "../src/config/game";
import { PACK_COOKIE } from "../src/features/language/packCookie";
import { en } from "../src/i18n/en";

/**
 * A bot game (#419) played to game over from the Versus area, as a guest on
 * a phone: it plays in the browser, so nothing is sent to the server.
 */
test.beforeEach(async ({ context }) => {
  await context.addCookies([
    { name: PACK_COOKIE, value: "ko-en", domain: "localhost", path: "/" },
  ]);
});

test("a bot game plays to game over, and the Versus area remembers BOT and the bot", async ({
  page,
}) => {
  // BLITZ is quick and almost always right: the match is over in a few rounds.
  test.setTimeout(150_000);
  await page.goto("/versus");

  const opponents = page.getByRole("radiogroup", {
    name: en.bots.opponentAria,
  });

  await opponents.getByRole("radio", { name: en.bots.bot }).click();
  await page.getByRole("radio", { name: new RegExp(BOTS.blitz.name) }).click();
  await page.getByRole("radio", { name: en.modes["multiple-choice"] }).click();
  // JOIN and the versus record are PLAYER's.
  await expect(page.getByText(en.versus.joinTitle)).toHaveCount(0);

  // Everything the game sends after this point; it should send nothing.
  const sent: string[] = [];

  await page.getByRole("link", { name: en.bots.play }).click();
  await expect(page).toHaveURL(/\/versus\/bot\?bot=blitz&game=multiple-choice/);
  page.on("request", (r) => {
    if (r.method() !== "GET") {
      sent.push(`${r.method()} ${r.url()}`);
    }
  });

  const again = page.getByRole("button", { name: en.bots.playAgain });

  await expect(again).toBeVisible({ timeout: 120_000 });
  await expect(page.getByText(en.versus.roundsWon)).toBeVisible();
  expect(sent.filter((s) => !s.includes("/_vercel/"))).toEqual([]);

  // PLAY AGAIN has focus; BACK goes to the Versus area, which remembers BOT and the bot.
  await expect(again).toBeFocused();
  await page.getByRole("link", { name: en.bots.back, exact: true }).click();
  await expect(page).toHaveURL(/\/versus$/);
  await expect(
    opponents.getByRole("radio", { name: en.bots.bot }),
  ).toHaveAttribute("aria-checked", "true");
  await expect(
    page.getByRole("radio", { name: new RegExp(BOTS.blitz.name) }),
  ).toHaveAttribute("aria-checked", "true");
});
