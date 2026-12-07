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
import { escapeRegExp, t } from "./fixtures/text";
import { test } from "./fixtures/versus";

/**
 * Arena (#418): two new accounts on different packs (Spanish, the pack the
 * answers fixture knows, and Korean) find each other and play their own
 * mixed challenges: Spanish answers right and Korean answers blind. Over
 * the local realtime stand-in, never Ably (ADR 0022).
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

/** The challenge's controls, whatever its format. */
function controls(page: Page) {
  const main = page.getByRole("main");

  return {
    main,
    input: main.getByRole("textbox", { name: en.inputLabel }),
    tiles: main.getByRole("group", { name: en.sentence.tileRow }),
    board: main.getByRole("group", { name: en.matchBoardLabel }),
    listening: main.getByRole("group", { name: en.listening.meaningsLabel }),
    check: main.getByRole("button", { name: en.sentence.check }),
    choices: main
      .getByRole("button")
      .and(page.locator(":not([aria-label])"))
      .filter({ hasNotText: en.sentence.check }),
  };
}

/** Answers the challenge on screen right, whatever its format, from the pack's own data. */
async function answerRight(page: Page) {
  const { main, input, tiles, board, listening, check, choices } =
    controls(page);

  if (await input.isVisible()) {
    await input.fill(answersTo(await prompt(page).innerText())[0] ?? "");
    await input.press("Enter");
  } else if (await tiles.isVisible()) {
    const words = sentenceWords(
      await prompt(page).innerText(),
      await optionNames(tiles.getByRole("button")),
    );

    for (const word of words) {
      // A tile's text is its word, after its key number if it shows one.
      await tiles
        .getByRole("button")
        .filter({ hasText: new RegExp(`(^|\\d)${escapeRegExp(word)}$`) })
        .first()
        .click();
    }

    await check.click();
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
}

/**
 * Answers the challenge on screen at once, with no idea of the answer: the
 * first option, the first word with the first meaning, the tiles as they
 * lie. Mostly wrong, and never late.
 */
async function answerBlind(page: Page) {
  const { input, tiles, board, check, choices } = controls(page);

  if (await input.isVisible()) {
    await input.fill("zzzz");
    await input.press("Enter");
  } else if (await tiles.isVisible()) {
    const count = await tiles.getByRole("button").count();

    for (let i = 0; i < count; i++) {
      await tiles.getByRole("button").first().click();
    }

    await check.click();
  } else if (await board.isVisible()) {
    const langs = await board
      .getByRole("button")
      .evaluateAll((buttons) =>
        buttons.map((b) => b.querySelector("[lang]")?.getAttribute("lang")),
      );

    await board.getByRole("button").first().click();
    await board
      .getByRole("button")
      .nth(
        Math.max(
          1,
          langs.findIndex((l) => l !== langs[0]),
        ),
      )
      .click();
  } else {
    await choices.first().click();
  }
}

/**
 * Plays `page`'s challenges with `answer` until the match is over: each as
 * soon as it shows, once (each item comes once a match).
 */
async function playToEnd(page: Page, answer: (page: Page) => Promise<void>) {
  const { input, tiles, choices } = controls(page);

  await expect(async () => {
    if (await over(page).isVisible()) {
      return;
    }

    await expect(
      input.or(tiles.getByRole("button")).or(choices).first(),
    ).toBeEnabled({ timeout: 5_000 });
    const asked = await prompt(page).innerText();

    await answer(page);
    await expect(async () => {
      if (!(await over(page).isVisible())) {
        expect(await prompt(page).innerText()).not.toBe(asked);
      }
    }).toPass({ intervals: [100], timeout: 15_000 });
    throw new Error("Still playing");
  }).toPass({ intervals: [0], timeout: 120_000 });
}

test("two players on different packs play a rated Arena match", async ({
  page,
  secondPlayer,
}) => {
  // Two signed-in browsers, up to a minute of matchmaking and a whole
  // match: past the 90s of test.slow() on a CI phone.
  test.setTimeout(180_000);
  const rival = await secondPlayer("ko-en");

  await findOpponent(page);
  await findOpponent(rival);
  // Matchmaking asks every few seconds, and a slow runner answers each ask
  // in several: pairing can take a while.
  await expect(page).toHaveURL(/\/arena\/[0-9a-f-]{36}$/, { timeout: 60_000 });
  await expect(rival).toHaveURL(page.url(), { timeout: 30_000 });

  // The Spanish player answers right, which breaks none of the rival's
  // hearts (ADR 0026); the Korean player answers blind, and each miss breaks
  // one of their own. Neither waits on the other.
  await Promise.all([
    playToEnd(page, answerRight),
    playToEnd(rival, answerBlind),
  ]);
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
