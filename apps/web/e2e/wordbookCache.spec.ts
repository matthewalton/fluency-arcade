import { PRACTICE_MIN_MISSED, RULES } from "@fluency-arcade/core/config/game";
import { en } from "@fluency-arcade/core/i18n/en";
import { expect, type Page } from "@playwright/test";

import { PACK_COOKIE } from "../src/features/language/packCookie";
import { answersTo, targetFor } from "./fixtures/answers";
import {
  band,
  hearts,
  openCardFromHub,
  playToGameOver,
  prompt,
} from "./fixtures/duel";
import { PACK } from "./fixtures/guest";
import { seedHistory, WORDS, wrong } from "./fixtures/history";
import { expectHydrated } from "./fixtures/hydration";
import { test as signedIn } from "./fixtures/signedIn";
import { press, versusHearts, versusOver } from "./fixtures/versus";
import {
  openWordbook,
  practiseButton,
  wordRow,
  wrongAnswer,
} from "./fixtures/wordbook";

/** The wrong answer the game gives: no other request carries it. */
const GIVEN = "qqqq";

/**
 * A signed-in player, and `rival`: a guest in a browser of their own on the
 * same device, closed when the test ends, pass or fail.
 */
const test = signedIn.extend<{ rival: Page }>({
  rival: async ({ browser }, provide, testInfo) => {
    const { baseURL, ...device } = testInfo.project.use;
    const context = await browser.newContext({ ...device, baseURL });

    await context.addCookies([
      { name: PACK_COOKIE, value: PACK, url: baseURL },
    ]);
    await provide(await context.newPage());
    await context.close();
  },
});

/** Missed words, so the Wordbook has PRACTISE MISSED WORDS to wait on. */
const seedMissed = (userId: string) =>
  seedHistory(userId, [
    {
      daysAgo: 1,
      rounds: WORDS.slice(0, PRACTICE_MIN_MISSED).map((w) => wrong(w)),
    },
  ]);

/** The server action that carries GIVEN (the game's record, or the Versus answer), once it is in. */
const givenLands = (page: Page) =>
  page.waitForResponse(
    (r) =>
      r.request().method() === "POST" &&
      "next-action" in r.request().headers() &&
      (r.request().postData() ?? "").includes(GIVEN),
  );

/** The opened row of a word with `meaning` shows GIVEN among its wrong answers. */
async function expectMissShown(page: Page, meaning: string) {
  // Any word with that meaning: the prompt doesn't say which one it asked.
  await wordRow(
    page,
    answersTo(meaning).map((target) => `${target} ${meaning}`),
  ).click();
  await expect(wrongAnswer(page, GIVEN)).toBeVisible();
}

/** Requests for the Wordbook's page data (RSC), prefetches aside. */
function wordbookLoads(page: Page) {
  const loads: string[] = [];

  page.on("request", (r) => {
    const headers = r.headers();

    if (
      new URL(r.url()).pathname === "/wordbook" &&
      "rsc" in headers &&
      !("next-router-prefetch" in headers)
    ) {
      loads.push(r.url());
    }
  });

  return loads;
}

/** The top bar's BACK, to the hub. */
async function backToHub(page: Page) {
  const back = page.getByRole("link", { name: en.nav.backAria, exact: true });

  await expectHydrated(back);
  await back.click();
  await expect(page).toHaveURL("/");
}

/** STUDY on the hub, to the Wordbook, once its rows have hydrated. */
async function study(page: Page) {
  const link = page.getByRole("link", { name: new RegExp(en.nav.study) });

  await expectHydrated(link);
  await link.click();
  await expect(page).toHaveURL("/wordbook");
  await expect(practiseButton(page)).toBeEnabled();
}

/**
 * Going back to the Wordbook with no game in between shows the page the
 * browser's router keeps; a game recorded clears it, so the Wordbook then
 * shows the game's miss (#501).
 */
test("the Wordbook stays cached until a game records words", async ({
  page,
  signedIn,
}) => {
  // The Wordbook twice, then a whole game and an opened row: past 30s on CI.
  test.slow();
  await seedMissed(signedIn.id);
  await openWordbook(page);
  const loads = wordbookLoads(page);

  // Wordbook, Single player, back to the Wordbook.
  await backToHub(page);
  const single = page.getByRole("link", { name: new RegExp(en.nav.single) });

  await expectHydrated(single);
  await single.click();
  await expect(page).toHaveURL("/play");
  await backToHub(page);
  await study(page);
  expect(loads).toEqual([]);

  // A game with a miss, reached without a page load.
  await backToHub(page);
  await openCardFromHub(page, en.modes["word-strike"], en.title.play);
  await page.getByRole("button", { name: en.start }).click();
  const go = page.getByRole("button", { name: en.go });

  await expect(go).toBeEnabled();
  const meaning = await prompt(page).innerText();

  // The game's record, which carries the wrong answer, lands before the Wordbook opens.
  const recorded = givenLands(page);

  await page.getByRole("textbox", { name: en.inputLabel }).fill(GIVEN);
  await go.click();
  await expect(band(page, en.wrong)).toBeVisible();
  await expect(hearts(page, RULES.startHearts - 1)).toBeVisible();
  await playToGameOver(page, RULES.startHearts - 1);
  await recorded;
  await page.getByRole("link", { name: en.wordbook.gameOverLink }).click();
  await expect(page).toHaveURL("/wordbook");
  await expectMissShown(page, meaning);
});

/**
 * A Versus match the rival ends clears the Wordbook this browser keeps too:
 * the player misses, the guest rival wins every round, and the player goes
 * back to the Wordbook without MENU (#501).
 */
test("a Versus match the rival ends clears the cached Wordbook", async ({
  page,
  signedIn,
  rival,
  isMobile,
}) => {
  // A joiner's browser must be in the room's presence by the first prompt
  // (`checkPresence`). Two WebKit browsers on a CI phone often connect later
  // than that, so the joiner is taken for gone before the match starts.
  test.skip(isMobile, "A CI phone joins a Versus room too late for presence");
  // The Wordbook, two browsers and a whole match: past 30s on CI.
  test.slow();
  await seedMissed(signedIn.id);
  await openWordbook(page);
  // The rival makes the room and waits in it; the player joins by its code
  // from the hub, so the browser keeps the Wordbook it holds.
  await rival.goto("/versus");
  const wordStrike = rival.getByRole("radio", {
    name: en.modes["word-strike"],
  });

  await expectHydrated(wordStrike);
  await wordStrike.click();
  await press(rival, en.versus.createButton);
  await expect(rival).toHaveURL(/\/versus\/[A-Z]{4}$/);
  const code = new URL(rival.url()).pathname.split("/").at(-1) ?? "";

  await backToHub(page);
  const versus = page.getByRole("link", { name: new RegExp(en.nav.versus) });

  await expectHydrated(versus);
  await versus.click();
  await expect(page).toHaveURL("/versus");
  const codeBox = page.getByRole("textbox", { name: en.versus.codeLabel });

  await expectHydrated(codeBox);
  await codeBox.fill(code);
  await press(page, en.versus.joinButton);
  await expect(page).toHaveURL(`/versus/${code}`);

  // The player misses the first word; the rival answers every word right.
  const input = page.getByRole("textbox", { name: en.inputLabel });
  const go = page.getByRole("button", { name: en.go });
  const rivalGo = rival.getByRole("button", { name: en.go });

  await expect(go).toBeEnabled();
  const meaning = await prompt(page).innerText();
  const answered = givenLands(page);

  await input.fill(GIVEN);
  await go.click();
  await answered;
  let last = "";

  for (let left = RULES.startHearts - 1; left >= 0; left--) {
    await expect(prompt(rival)).not.toHaveText(last);
    await expect(rivalGo).toBeEnabled();
    last = await prompt(rival).innerText();
    await rival
      .getByRole("textbox", { name: en.inputLabel })
      .fill(targetFor(last));
    await rivalGo.click();
    await expect(versusHearts(page, "you", left)).toBeVisible();
  }

  await expect(versusOver(page)).toContainText(en.versus.youLose);

  // Back the way the player came, not MENU: the room, then the Versus area.
  await page.goBack();
  await expect(page).toHaveURL("/versus");
  await backToHub(page);
  await study(page);
  await expectMissShown(page, meaning);
});
