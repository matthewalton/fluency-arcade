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
 * answers fixture knows, and Korean) find each other, play their own mixed
 * challenges, and one runs out of hearts. Over the local realtime stand-in,
 * never Ably (ADR 0022).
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

/**
 * Answers the challenge on screen wrong, whatever its format. A Listening
 * word is never written, so its pick may be right by chance; the caller
 * tries again on the next challenge.
 */
async function answerWrong(page: Page) {
  const main = page.getByRole("main");
  const input = main.getByRole("textbox", { name: en.inputLabel });
  const tiles = main.getByRole("group", { name: en.sentence.tileRow });
  const board = main.getByRole("group", { name: en.matchBoardLabel });
  const choices = main
    .getByRole("button")
    .and(page.locator(":not([aria-label])"))
    .filter({ hasNotText: en.sentence.check });

  await expect(
    input.or(tiles.getByRole("button")).or(choices).first(),
  ).toBeEnabled();

  if (await input.isVisible()) {
    await input.fill("zzzz");
    await input.press("Enter");
  } else if (await tiles.isVisible()) {
    const words = sentenceWords(
      await prompt(page).innerText(),
      await tiles.getByRole("button").allTextContents(),
    );

    for (const word of words.reverse()) {
      await tiles
        .getByRole("button", { name: word, exact: true })
        .first()
        .click();
    }

    await main.getByRole("button", { name: en.sentence.check }).click();
  } else if (await board.isVisible()) {
    const tile = (lang: string) =>
      board
        .getByRole("button")
        .filter({ has: page.locator(`[lang='${lang}']`) });
    const words = await tile(LANGS.target).allInnerTexts();
    const meanings = await tile(LANGS.base).allInnerTexts();
    const word = words[0] ?? "";
    const wrong = meanings.find((m) => !meaningsOf(word).includes(m)) ?? "";

    await tile(LANGS.target).getByText(word, { exact: true }).click();
    await tile(LANGS.base).getByText(wrong, { exact: true }).click();
  } else {
    // Gap Guard asks a sentence, Multiple choice a word; Listening shows neither.
    const shown = await prompt(page).innerText();
    const accepted = [...gapAnswers(shown), ...answersTo(shown)];
    const names = await optionNames(choices);
    const index = Math.max(
      0,
      names.findIndex((n) => !accepted.includes(n)),
    );

    await choices.nth(index).click();
  }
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
  await expect(page).toHaveURL(/\/arena\/[0-9a-f-]{36}$/);
  await expect(rival).toHaveURL(page.url());

  // The Spanish player misses until their hearts run out: each miss breaks
  // one of their own hearts, and a right answer would break none.
  await expect(ownHearts(page, RULES.startHearts)).toBeVisible();
  await expect(async () => {
    if (!(await over(page).isVisible())) {
      await answerWrong(page);
    }

    await expect(over(page)).toBeVisible({ timeout: 4_000 });
  }).toPass({ timeout: 60_000 });
  await expect(ownHearts(page, 0)).toBeVisible();

  // Equal ratings at K 32: the winner takes 16 from the loser.
  await expect(over(page)).toContainText(en.arena.youLose);
  await expect(over(page)).toContainText(`${ARENA.startRating - 16}−16`);
  await expect(over(rival)).toContainText(en.arena.youWin);
  await expect(over(rival)).toContainText(`${ARENA.startRating + 16}+16`);
  await expect(
    rival.getByRole("button", { name: en.arena.rematch }),
  ).toBeVisible();

  // The winner's door shows the new rating.
  await rival.goto("/multiplayer");
  await expect(arenaDoor(rival)).toContainText(String(ARENA.startRating + 16));
});
