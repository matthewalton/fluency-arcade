import { ARENA, RULES } from "@fluency-arcade/core/config/game";
import { en } from "@fluency-arcade/core/i18n/en";
import { expect, type Locator, type Page } from "@playwright/test";

import {
  answersTo,
  gapAnswers,
  LANGS,
  meaningsOf,
  sentenceWords,
} from "./fixtures/answers";
import { prompt } from "./fixtures/duel";
import { expectHydrated } from "./fixtures/hydration";
import { t } from "./fixtures/text";
import { test } from "./fixtures/versus";

/**
 * Arena (#418): two new accounts on different packs (Spanish, the pack the
 * answers fixture knows, and Korean) find each other and play their own
 * mixed challenges: Spanish answers right and Korean lets every fuse run
 * out. Over the local realtime stand-in, never Ably (ADR 0022).
 */

/** This player's own hearts in the Arena HUD, showing `n` left. */
const ownHearts = (page: Page, n: number) =>
  page.getByRole("img", {
    name: t("heartsAria", { who: en.you, n, max: RULES.startHearts }),
    exact: true,
  });

/** Game over, as this player sees it. */
const over = (page: Page) =>
  page.getByRole("status").filter({ hasText: en.arena.ratingLabel });

/** The Arena door's link on the Multiplayer page, with the rating it shows. */
const arenaDoor = (page: Page) =>
  page.getByRole("link", { name: new RegExp(en.multiplayer.arenaAction) });

/** Opens the Multiplayer page and presses FIND OPPONENT. */
async function findOpponent(page: Page) {
  await page.goto("/multiplayer");
  const door = arenaDoor(page);

  await expectHydrated(door);
  await expect(door).toContainText(String(ARENA.startRating));
  await door.click();
  await expect(page).toHaveURL("/arena");
}

/** Every option's name, without the key number in front. */
const optionNames = (options: Locator) =>
  options.evaluateAll((buttons) =>
    buttons.map((b) =>
      b.textContent.replace(
        b.querySelector("[aria-hidden='true']")?.textContent ?? "",
        "",
      ),
    ),
  );

/** The word the fake speech last said (a Listening prompt is never written). */
const lastSpoken = (page: Page) =>
  page.evaluate(() =>
    "e2eSpoken" in window && Array.isArray(window.e2eSpoken)
      ? String(window.e2eSpoken.at(-1))
      : "",
  );

/** Answers the challenge on screen right, whatever its format, from the pack's own data. */
async function answerRight(page: Page) {
  const main = page.getByRole("main");
  const input = main.getByRole("textbox", { name: en.inputLabel });
  const tiles = main.getByRole("group", { name: en.sentence.tileRow });
  const board = main.getByRole("group", { name: en.matchBoardLabel });
  const listening = main.getByRole("group", {
    name: en.listening.meaningsLabel,
  });
  const choices = main
    .getByRole("button")
    .and(page.locator(":not([aria-label])"))
    .filter({ hasNotText: en.sentence.check });

  await expect(
    input.or(tiles.getByRole("button")).or(choices).first(),
  ).toBeEnabled();
  const asked = await prompt(page).innerText();

  if (await input.isVisible()) {
    await input.fill(answersTo(await prompt(page).innerText())[0] ?? "");
    await input.press("Enter");
  } else if (await tiles.isVisible()) {
    const words = sentenceWords(
      await prompt(page).innerText(),
      await tiles.getByRole("button").allTextContents(),
    );

    for (const word of words) {
      await tiles
        .getByRole("button", { name: word, exact: true })
        .first()
        .click();
    }

    await main.getByRole("button", { name: en.sentence.check }).click();
  } else if (await board.isVisible()) {
    // Every pair on the board: the third one clears it.
    const tile = (lang: string) =>
      board
        .getByRole("button")
        .filter({ has: page.locator(`[lang='${lang}']`) });
    const words = await tile(LANGS.target).allInnerTexts();
    const meanings = await tile(LANGS.base).allInnerTexts();

    for (const word of words) {
      const meaning = meaningsOf(word).find((m) => meanings.includes(m));

      if (meaning) {
        await tile(LANGS.target).getByText(word, { exact: true }).click();
        await tile(LANGS.base).getByText(meaning, { exact: true }).click();
      }
    }
  } else {
    // Listening says its word; Gap Guard shows a sentence and its
    // translation; Multiple choice a word or a meaning.
    const accepted = (await listening.isVisible())
      ? meaningsOf(await lastSpoken(page))
      : (await main.getByRole("paragraph").allInnerTexts()).flatMap((p) => [
          ...gapAnswers(p),
          ...answersTo(p),
        ]);
    const names = await optionNames(choices);

    await choices
      .nth(
        Math.max(
          0,
          names.findIndex((n) => accepted.includes(n)),
        ),
      )
      .click();
  }

  // Once per challenge: on to the next one (each item comes once a match), or game over.
  await expect(async () => {
    if (!(await over(page).isVisible())) {
      expect(await prompt(page).innerText()).not.toBe(asked);
    }
  }).toPass({ intervals: [100], timeout: 15_000 });
}

test("two players on different packs play a rated Arena match", async ({
  page,
  secondPlayer,
}) => {
  // Two signed-in browsers and a whole match: past 30s on CI.
  test.slow();
  const rival = await secondPlayer("ko-en");

  await findOpponent(page);
  await findOpponent(rival);
  // Matchmaking asks every few seconds, and a slow runner answers each ask
  // in several: pairing can take a while.
  await expect(page).toHaveURL(/\/arena\/[0-9a-f-]{36}$/, { timeout: 60_000 });
  await expect(rival).toHaveURL(page.url(), { timeout: 30_000 });

  // The Spanish player answers every challenge right, which breaks none of
  // the rival's hearts (ADR 0026); the Korean player answers nothing, and
  // their fuses run out on all three.
  // Each challenge is answered as soon as it shows: fuses shorten for both
  // players as the rival's hearts go.
  await expect(async () => {
    if (await over(page).isVisible()) {
      return;
    }

    await answerRight(page);
    throw new Error("Still playing");
  }).toPass({ intervals: [0], timeout: 120_000 });
  // A slow runner may let one of the winner's fuses run out too; the loser's
  // hearts are all gone. (The reducer's tests hold that a right answer breaks
  // no rival heart.)
  await expect(ownHearts(rival, 0)).toBeVisible();

  // Equal ratings at K 32: the winner takes 16 from the loser.
  await expect(over(page)).toContainText(en.arena.youWin);
  await expect(over(page)).toContainText(`${ARENA.startRating + 16}+16`);
  await expect(over(rival)).toContainText(en.arena.youLose);
  await expect(over(rival)).toContainText(`${ARENA.startRating - 16}−16`);
  await expect(
    rival.getByRole("button", { name: en.arena.rematch }),
  ).toBeVisible();

  // The winner's door shows the new rating.
  await page.goto("/multiplayer");
  await expect(arenaDoor(page)).toContainText(String(ARENA.startRating + 16));
});
