import { PRACTICE_MIN_MISSED, RULES } from "@fluency-arcade/core/config/game";
import { HAS_CONTENT } from "@fluency-arcade/core/game/minigames/shared/content";
import type { MinigameId } from "@fluency-arcade/core/game/minigames/shared/ids";
import { en } from "@fluency-arcade/core/i18n/en";
import meta from "@fluency-arcade/core/packs/es-en/meta.json";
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
import { expectHydrated } from "./fixtures/hydration";
import { test } from "./fixtures/signedIn";
import { t } from "./fixtures/text";
import { duePractise, openWordbook, wordRow } from "./fixtures/wordbook";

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
  await expect(page.getByText(en.wordbook.card.howWell)).toBeVisible();
});

// The countdown is run down with the clock, never waited out (#631). STUDY to
// the Wordbook is in wordbookCache.spec.ts.
test("FOCUS TODAY's PRACTISE practises the DUE items", async ({
  page,
  signedIn,
}) => {
  const missed = WORDS.slice(0, PRACTICE_MIN_MISSED);

  await seedHistory(signedIn.id, [
    { daysAgo: 1, rounds: missed.map((w) => wrong(w)) },
  ]);
  await openWordbook(page);
  await duePractise(page, missed.length).click();
  await page.getByRole("button", { name: en.start }).click();

  await expect(page.getByText(en.practice.tag)).toBeVisible();
  await fastForwardTo(page, prompt(page));
  expect(missed.flatMap((w) => w.base)).toContain(
    await prompt(page).innerText(),
  );
});

// Every minigame played, so the missed words are Stik's only hub tip that
// applies, whatever the day's rotation.
test("the practice chooser says why a way with too few misses is locked", async ({
  page,
  signedIn,
}) => {
  const missed = WORDS.slice(0, 3);
  const others = (Object.keys(HAS_CONTENT) as MinigameId[]).filter(
    (id) => id !== "word-strike",
  );

  await seedHistory(signedIn.id, [
    ...others.map((minigameId) => ({ daysAgo: 1, rounds: [], minigameId })),
    { daysAgo: 1, rounds: missed.map((w) => wrong(w)) },
  ]);
  await page.goto("/");
  const practise = page.getByRole("button", { name: en.practice.button });

  await expectHydrated(practise);
  await practise.click();

  const chooser = page.getByRole("dialog", { name: en.practice.chooserTitle });
  const locked = chooser.getByRole("button", {
    name: t("practice.wayOffAria", {
      way: t("practice.directionWay", {
        from: meta.base.name,
        to: meta.target.name,
      }),
      n: missed.length,
      need: PRACTICE_MIN_MISSED,
    }),
  });

  await expect(locked).toBeDisabled();
  await expect(locked).toContainText(
    t("practice.tooFew", { n: PRACTICE_MIN_MISSED }),
  );
});
