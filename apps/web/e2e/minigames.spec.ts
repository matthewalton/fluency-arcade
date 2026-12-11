import { RACE, RULES } from "@fluency-arcade/core/config/game";
import { en } from "@fluency-arcade/core/i18n/en";
import type { Locator, Page } from "@playwright/test";
import { expect } from "@playwright/test";

import {
  answersTo,
  gapAnswers,
  LANGS,
  meaningsOf,
  sentenceWords,
  targetFor,
} from "./fixtures/answers";
import {
  band,
  fastForwardTo,
  hearts,
  openCard,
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
  await expect(page.getByRole("img", { name: `${en.score} 0` })).toBeVisible();
  await expect(go).toBeEnabled();
  await input.fill(targetFor(await prompt(page).innerText()));
  await go.click();
  await expect(band(page, en.correct)).toBeVisible();
  await expect(
    page.getByRole("img", { name: new RegExp(`^${en.score} [1-9]\\d*$`) }),
  ).toBeVisible();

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
  await answerChoices(page, choices(page), async () =>
    gapAnswers(
      await page.getByRole("main").getByRole("paragraph").nth(1).innerText(),
    ),
  );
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
    const words = sentenceWords(
      translation,
      await tiles.getByRole("button").allTextContents(),
    );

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

test("Typing race's time bar stays lit until time's up", async ({ page }) => {
  const start = page.getByRole("button", { name: en.start });
  const beat = (text: string) =>
    page.getByRole("status").getByText(text, { exact: true });
  const text = page
    .locator("label")
    .filter({ hasText: en.race.textLabel })
    .locator(`[lang='${LANGS.target}']`);
  const segments = page
    .getByRole("meter", { name: en.timeLeftAria })
    .locator(":scope > span");

  await openCard(page, en.modes["typing-race"], en.title.play);
  await expectHydrated(start);
  // Paused before START, the race starts at a moment the test knows. The ready
  // screen runs no clock, so pausing a minute ahead jumps over nothing, and no
  // runner is slow enough for that minute to be past by the time it pauses.
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 60_000));
  await start.click();

  // Each beat of the countdown is on screen before the clock moves to the next.
  for (let n = RULES.countdownFrom - 1; n > 0; n--) {
    await page.clock.fastForward(RULES.countdownBeatMs);
    await expect(beat(String(n))).toBeVisible();
  }

  await page.clock.fastForward(RULES.countdownBeatMs);
  await expect(beat(en.countdownGo)).toBeVisible();
  await page.clock.fastForward(RULES.countdownGoMs);
  await expect(text).toBeVisible();
  // The race started at this paused moment: one jump leaves two seconds.
  await page.clock.fastForward(RACE.runMs - 2000);
  await expect(
    page.getByRole("timer", { name: t("race.timeLeftAria", { n: 2 }) }),
  ).toBeVisible();
  // One segment's worth of time left: the middle pair is still lit, the ends burnt out.
  const burnt = await segments
    .first()
    .evaluate((el) => getComputedStyle(el).backgroundColor);

  await expect(segments.nth(9)).not.toHaveCSS("background-color", burnt);
  await expect(segments.nth(10)).not.toHaveCSS("background-color", burnt);
});

test("Typing race counts every letter typed at speed", async ({ page }) => {
  const text = page
    .locator("label")
    .filter({ hasText: en.race.textLabel })
    .locator(`[lang='${LANGS.target}']`);
  const input = page.getByRole("textbox", { name: en.race.inputLabel });

  await startDuel(page, en.modes["typing-race"]);
  await expect(text).toBeVisible();
  await expectHydrated(input);
  // Whatever text was dealt: a letter after an accent is covered by raceCaret's unit test.
  const right = (await text.locator(":scope > span").allInnerTexts()).slice(
    0,
    4,
  );

  await input.pressSequentially(`${right.join(" ")} zzzz `);
  // Every word typed right is right: only the last one is wrong.
  const n = Math.round((right.length / (right.length + 1)) * 100);

  await expect(
    page.getByRole("img", { name: t("race.accuracyAria", { n }) }),
  ).toBeVisible();
});

test("Matching pairs' HOW TO PLAY has no stage bar or direction", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "On a phone HOW TO PLAY is in the SETTINGS dialog.");
  const howTo = page.getByRole("region", { name: en.title.howTo });
  const pick = (name: string) =>
    page.getByRole("button", { name: name.toUpperCase(), exact: true });
  const stages = t("sharedRules.stages", {
    hearts: RULES.startHearts,
    step: RULES.fuseStepMs / 1000,
  });

  await page.goto("/play");
  await expectHydrated(pick(en.modes["matching-pairs"]));
  await pick(en.modes["matching-pairs"]).click();
  await expect(howTo).toContainText(
    t("sharedRules.combo", { cap: RULES.comboCap }),
  );
  await expect(howTo).toContainText(en.minigameInfo["matching-pairs"].rule);
  await expect(howTo).not.toContainText(/stage bar|direction/i);

  await pick(en.modes["word-strike"]).click();
  await expect(howTo).toContainText(stages);
  await expect(howTo).toContainText(en.minigameInfo["word-strike"].rule);
});
