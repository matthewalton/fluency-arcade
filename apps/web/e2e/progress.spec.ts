import { PRACTICE_MIN_MISSED, RULES } from "@fluency-arcade/core/config/game";
import { en } from "@fluency-arcade/core/i18n/en";
import { expect } from "@playwright/test";

import { answersTo } from "./fixtures/answers";
import {
  band,
  fastForwardTo,
  hearts,
  playToGameOver,
  prompt,
  startDuel,
} from "./fixtures/duel";
import { seedHistory, WORDS, wrong } from "./fixtures/history";
import { test } from "./fixtures/signedIn";
import {
  focusPractise,
  openWordbook,
  wordRow,
  wrongAnswer,
} from "./fixtures/wordbook";

test("a game's misses go into the Wordbook", async ({ page, isMobile }) => {
  test.slow(
    isMobile,
    "A whole game, then the Wordbook and an opened row: past 30s on a CI phone",
  );
  const input = page.getByRole("textbox", { name: en.inputLabel });
  const go = page.getByRole("button", { name: en.go });

  await startDuel(page, en.modes["word-strike"]);
  await expect(go).toBeEnabled();

  const meaning = await prompt(page).innerText();

  await input.fill("zzzz");
  await go.click();
  await expect(band(page, en.wrong)).toBeVisible();
  await expect(hearts(page, RULES.startHearts - 1)).toBeVisible();
  await playToGameOver(page, RULES.startHearts - 1);

  await page.getByRole("link", { name: en.wordbook.gameOverLink }).click();

  // Any word with that meaning: the prompt doesn't say which one it asked.
  const word = wordRow(
    page,
    answersTo(meaning).map((target) => `${target} ${meaning}`),
  );

  await expect(word).toContainText(en.wordbook.missedMeta);
  await word.click();
  await expect(wrongAnswer(page, "zzzz")).toBeVisible();
});

// The countdown is run down with the clock, never waited out (#631). STUDY to
// the Wordbook is in wordbookCache.spec.ts.
test("FOCUS TODAY's PRACTISE practises exactly the focus items", async ({
  page,
  signedIn,
}) => {
  const missed = WORDS.slice(0, PRACTICE_MIN_MISSED);

  await seedHistory(signedIn.id, [
    { daysAgo: 1, rounds: missed.map((w) => wrong(w)) },
  ]);
  await openWordbook(page);
  await focusPractise(page, missed.length).click();
  await page.getByRole("button", { name: en.start }).click();

  await expect(page.getByText(en.practice.tag)).toBeVisible();
  await fastForwardTo(page, prompt(page));
  expect(missed.flatMap((w) => w.base)).toContain(
    await prompt(page).innerText(),
  );
});
