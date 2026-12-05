import type { Locator, Page } from "@playwright/test";
import { expect } from "@playwright/test";

import { RACE, RULES } from "../src/config/game";
import { en } from "../src/i18n/en";
import {
  answersTo,
  gapAnswer,
  LANGS,
  meaningsOf,
  sentenceWords,
  targetFor,
} from "./fixtures/answers";
import {
  band,
  fastForwardTo,
  hearts,
  playToGameOver,
  stageBar,
  startAgain,
  startDuel,
} from "./fixtures/duel";
import { test } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";
import { t } from "./fixtures/text";

/**
 * Each solo minigame from START to game over, as a guest: one right answer,
 * one wrong one, the fuse running out on the hearts left, then START again.
 */

/** The round's prompt: the first paragraph on the board. */
const prompt = (page: Page) =>
  page.getByRole("main").getByRole("paragraph").first();

/** After one wrong answer, plays on to game over and starts again. */
async function finish(page: Page) {
  await expect(hearts(page, RULES.startHearts - 1)).toBeVisible();
  await playToGameOver(page, RULES.startHearts - 1);
  await startAgain(page);
}

test("Word Strike", async ({ page }) => {
  const input = page.getByRole("textbox", { name: en.inputLabel });
  const go = page.getByRole("button", { name: en.go });

  await startDuel(page, en.modes["word-strike"]);
  await expect(go).toBeEnabled();
  await input.fill(targetFor(await prompt(page).innerText()));
  await go.click();
  await expect(band(page, en.correct)).toBeVisible();

  await expect(go).toBeEnabled();
  await input.fill("zzzz");
  await go.click();
  await expect(band(page, en.wrong)).toBeVisible();
  await finish(page);
});

/** A choice minigame's answer buttons: every button on the board but the bar's. */
const choices = (page: Page) =>
  page
    .getByRole("main")
    .getByRole("button")
    .and(page.locator(":not([aria-label])"))
    .filter({ hasNotText: en.start });

/**
 * Picks the right option, then in the next round a wrong one. `rightAnswers`
 * reads the round on the board and says which answers it takes.
 */
async function answerChoices(
  page: Page,
  options: Locator,
  rightAnswers: () => Promise<string[]>,
) {
  const pick = async (right: boolean) => {
    await expect(options.first()).toBeEnabled();
    const accepted = await rightAnswers();
    // Each option's name: its text without the key number in front.
    const names = await options.evaluateAll((buttons) =>
      buttons.map((b) =>
        b.textContent.replace(
          b.querySelector("[aria-hidden='true']")?.textContent ?? "",
          "",
        ),
      ),
    );
    const index = names.findIndex((n) => accepted.includes(n) === right);

    if (index < 0) {
      throw new Error(
        `No ${right ? "right" : "wrong"} answer in ${names.join(", ")}`,
      );
    }

    await options.nth(index).click();
    await expect(
      right ? stageBar(page, 1) : hearts(page, RULES.startHearts - 1),
    ).toBeVisible();
  };

  await pick(true);
  await pick(false);
}

test("Gap Guard", async ({ page }) => {
  await startDuel(page, en.modes["gap-guard"]);
  // The sentence with its gap, then its translation.
  await answerChoices(page, choices(page), async () => [
    gapAnswer(
      await page.getByRole("main").getByRole("paragraph").nth(1).innerText(),
    ),
  ]);
  await finish(page);
});

test("Multiple choice", async ({ page }) => {
  await startDuel(page, en.modes["multiple-choice"]);
  // It asks both ways: a meaning or a Spanish word.
  await answerChoices(page, choices(page), async () =>
    answersTo(await prompt(page).innerText()),
  );
  await finish(page);
});

test("Listening", async ({ page }) => {
  await startDuel(page, en.modes.listening);
  await answerChoices(
    page,
    page
      .getByRole("group", { name: en.listening.meaningsLabel })
      .getByRole("button"),
    async () => {
      const spoken = await page.evaluate(() =>
        "e2eSpoken" in window && Array.isArray(window.e2eSpoken)
          ? String(window.e2eSpoken.at(-1))
          : "",
      );

      return meaningsOf(spoken);
    },
  );
  await finish(page);
});

test("Sentence building", async ({ page }) => {
  const tiles = page.getByRole("group", { name: en.sentence.tileRow });

  /** Places the round's tiles in the sentence's order, or back to front, checks it, and returns its translation. */
  const build = async (order: "right" | "reversed") => {
    await expect(tiles.getByRole("button").first()).toBeEnabled();
    const translation = await prompt(page).innerText();
    const words = sentenceWords(translation);

    for (const word of order === "right" ? words : words.reverse()) {
      await tiles
        .getByRole("button", { name: word, exact: true })
        .first()
        .click();
    }

    await page.getByRole("button", { name: en.sentence.check }).click();

    return translation;
  };

  await startDuel(page, en.modes["sentence-building"]);
  const first = await build("right");

  await expect(band(page, en.correct)).toBeVisible();

  // The next round's sentence.
  await expect(prompt(page)).not.toHaveText(first);
  await build("reversed");
  await expect(band(page, en.wrong)).toBeVisible();
  await finish(page);
});

test("Matching Pairs", async ({ page }) => {
  const board = page.getByRole("group", { name: en.matchBoardLabel });
  // Each tile is in Spanish or English; a cognate ("horrible") is both.
  const spanish = board.locator(`button[lang='${LANGS.target}']`);
  const english = board.locator(`button[lang='${LANGS.base}']`);
  const tile = (side: Locator, name: string) =>
    side.getByText(name, { exact: true });

  await startDuel(page, en.modes["matching-pairs"]);
  await expect(spanish.first()).toBeEnabled();
  const words = await spanish.allInnerTexts();
  const meanings = await english.allInnerTexts();
  const meaningOf = (word: string) =>
    meaningsOf(word).find((m) => meanings.includes(m));
  const word = words.find(meaningOf) ?? "";
  const meaning = meaningOf(word);

  if (!meaning) {
    throw new Error(
      `No pair on the board: ${[...words, ...meanings].join(", ")}`,
    );
  }

  await tile(spanish, word).click();
  await tile(english, meaning).click();
  await expect(tile(spanish, word)).toBeDisabled();

  // Another Spanish word with a meaning that isn't its own: a wrong pair.
  const other = words.find((w) => w !== word) ?? "";
  const notItsMeaning = meanings.find(
    (m) => m !== meaning && !meaningsOf(other).includes(m),
  );

  if (!notItsMeaning) {
    throw new Error(`No wrong pair on the board: ${meanings.join(", ")}`);
  }

  await tile(spanish, other).click();
  await tile(english, notItsMeaning).click();
  await finish(page);
});

test("Typing race", async ({ page }) => {
  // The text's words, shown once the countdown is over.
  const text = page
    .locator("label")
    .filter({ hasText: en.race.textLabel })
    .locator(`[lang='${LANGS.target}']`);
  const input = page.getByRole("textbox", { name: en.race.inputLabel });

  await startDuel(page, en.modes["typing-race"]);
  await expect(text).toBeVisible();
  await expectHydrated(input);
  // Each word of the text is its own span.
  const first = await text.locator(":scope > span").first().innerText();

  await input.pressSequentially(`${first} zzzz `);
  // One word right of two finished.
  await expect(
    page.getByRole("img", { name: t("race.accuracyAria", { n: 50 }) }),
  ).toBeVisible();
  // The clock runs out: 60 seconds in one jump.
  await page.clock.fastForward(RACE.runMs);
  await fastForwardTo(page, page.getByText(en.race.timesUp));
  await page.getByRole("button", { name: en.start }).click();
  await expect(input).toBeEditable();
});

test("Typing race counts every letter typed at speed", async ({ page }) => {
  const text = page
    .locator("label")
    .filter({ hasText: en.race.textLabel })
    .locator(`[lang='${LANGS.target}']`);
  const input = page.getByRole("textbox", { name: en.race.inputLabel });
  // An accent or tilde, which a keyboard may commit as text instead of a key.
  const accented = (word: string) => word.normalize("NFD") !== word;

  await startDuel(page, en.modes["typing-race"]);
  await expect(text).toBeVisible();
  await expectHydrated(input);
  const words = await text.locator(":scope > span").allInnerTexts();
  // At least four words, through the first accented one.
  const upTo = Math.max(3, words.findIndex(accented));

  if (!words.slice(0, upTo + 1).some(accented)) {
    throw new Error(`No accented word in the text: ${words.join(" ")}`);
  }

  const right = words.slice(0, upTo + 1);

  await input.pressSequentially(`${right.join(" ")} zzzz `);
  // Every word typed right is right: only the last one is wrong.
  const n = Math.round((right.length / (right.length + 1)) * 100);

  await expect(
    page.getByRole("img", { name: t("race.accuracyAria", { n }) }),
  ).toBeVisible();
});
