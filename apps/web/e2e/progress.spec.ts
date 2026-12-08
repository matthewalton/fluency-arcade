import { PRACTICE_MIN_MISSED, RULES } from "@fluency-arcade/core/config/game";
import { en } from "@fluency-arcade/core/i18n/en";
import { getPackShell } from "@fluency-arcade/core/packs/index";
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
import { PACK } from "./fixtures/guest";
import { seedHistory, WORDS, wrong } from "./fixtures/history";
import { test } from "./fixtures/signedIn";
import { t } from "./fixtures/text";
import {
  openWordbook,
  practiseButton,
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

// Opened at the Wordbook, and the countdown run down with the clock: on a
// CI phone the hub, the Wordbook and the duel's countdown in real time took
// the whole 30s, so the test ran out on GO! (#631). STUDY to the Wordbook is
// in wordbookCache.spec.ts.
test("the Wordbook practises the missed words", async ({ page, signedIn }) => {
  const { meta } = getPackShell(PACK);
  const missed = WORDS.slice(0, PRACTICE_MIN_MISSED);

  await seedHistory(signedIn.id, [
    { daysAgo: 0, rounds: missed.map((w) => wrong(w)) },
  ]);
  await openWordbook(page);
  await practiseButton(page).click();
  await page
    .getByRole("dialog", { name: en.practice.chooserTitle })
    .getByRole("link", {
      name: t("practice.wayAria", {
        way: t("practice.directionWay", {
          from: meta.base.name,
          to: meta.target.name,
        }),
        n: missed.length,
      }),
    })
    .click();
  await page.getByRole("button", { name: en.start }).click();

  await expect(page.getByText(en.practice.tag)).toBeVisible();
  await fastForwardTo(page, prompt(page));
  expect(missed.flatMap((w) => w.base)).toContain(
    await prompt(page).innerText(),
  );
});
