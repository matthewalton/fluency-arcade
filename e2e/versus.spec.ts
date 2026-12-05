import { expect, type Page, type TestInfo } from "@playwright/test";

import { RULES } from "../src/config/game";
import { PACK_COOKIE } from "../src/features/language/packCookie";
import { learnPacks } from "../src/features/learn/learnPage";
import { en } from "../src/i18n/en";
import { targetFor } from "./fixtures/answers";
import { PACK, test } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";
import { t } from "./fixtures/text";
import {
  duelHeading,
  NO_ABLY_KEY_REASON,
  noAblyKey,
  openVersus,
  press,
  rivalWins,
  secondGuest,
  versusHearts,
  versusOver,
} from "./fixtures/versus";

/**
 * Two guests, each in their own browser, play Word Strike against each
 * other. Each test waits on what each player sees of the room.
 */
test.skip(noAblyKey, NO_ABLY_KEY_REASON);

const WORD_STRIKE = en.modes["word-strike"];

/** The round's prompt: the first paragraph on the board. */
const prompt = (page: Page) =>
  page.getByRole("main").getByRole("paragraph").first();

/**
 * `winner` answers every round right first, breaking a heart of `loser`'s
 * each time, up to game over.
 */
async function playToWin(winner: Page, loser: Page) {
  const input = winner.getByRole("textbox", { name: en.inputLabel });
  const go = winner.getByRole("button", { name: en.go });
  let last = "";

  for (let left = RULES.startHearts - 1; left >= 0; left--) {
    // The next round's word.
    await expect(prompt(winner)).not.toHaveText(last);
    await expect(go).toBeEnabled();
    last = await prompt(winner).innerText();
    await input.fill(targetFor(last));
    await go.click();
    await expect(versusHearts(winner, "rival", left)).toBeVisible();
    await expect(versusHearts(loser, "you", left)).toBeVisible();
  }
}

test("two guests play a room joined by its code, then a rematch", async ({
  page,
  browser,
}, testInfo) => {
  const rival = await secondGuest(browser, testInfo);

  await openVersus(page);
  const wordStrike = page.getByRole("radio", { name: WORD_STRIKE });

  await expectHydrated(wordStrike);
  await wordStrike.click();
  await press(page, en.versus.createButton);
  await expect(page).toHaveURL(/\/versus\/[A-Z]{4}$/);
  const code = new URL(page.url()).pathname.split("/").at(-1) ?? "";

  await expect(
    page.getByRole("img", {
      name: t("versus.codeAria", { letters: code.split("").join(" ") }),
    }),
  ).toBeVisible();

  // The friend types the code in.
  await openVersus(rival);
  const codeBox = rival.getByRole("textbox", { name: en.versus.codeLabel });

  await expectHydrated(codeBox);
  await codeBox.fill(code);
  await press(rival, en.versus.joinButton);
  await expect(rival).toHaveURL(`/versus/${code}`);
  await expect(duelHeading(page, WORD_STRIKE)).toBeVisible();
  await expect(duelHeading(rival, WORD_STRIKE)).toBeVisible();

  await playToWin(page, rival);
  await expect(versusOver(page)).toContainText(en.versus.youWin);
  await expect(versusOver(rival)).toContainText(en.versus.youLose);
  await expect(versusOver(rival)).toContainText(rivalWins);

  // REMATCH from both: fresh hearts in the same room.
  await press(page, en.versus.rematch);
  await press(rival, en.versus.rematch);
  await expect(versusOver(page)).toBeHidden();
  await expect(versusOver(rival)).toBeHidden();
  await expect(versusHearts(page, "rival", RULES.startHearts)).toBeVisible();
  await expect(versusHearts(rival, "you", RULES.startHearts)).toBeVisible();
  await expect(page).toHaveURL(`/versus/${code}`);

  await rival.context().close();
});

/**
 * Open rooms pair strangers learning the same pack, so each worker running
 * this test learns its own pack (learned from English, so the interface
 * text is the tests'): tests running side by side (both projects,
 * or a repeat) can't take each other's room.
 */
const openRoomPack = (testInfo: TestInfo) => {
  const packs = learnPacks();

  return packs[testInfo.parallelIndex % packs.length]?.id ?? PACK;
};

test("a guest takes another guest's open room with FIND OPPONENT", async ({
  page,
  browser,
}, testInfo) => {
  const pack = openRoomPack(testInfo);
  const stranger = await secondGuest(browser, testInfo, pack);

  await page
    .context()
    .addCookies([
      { name: PACK_COOKIE, value: pack, url: testInfo.project.use.baseURL },
    ]);
  const finding = page
    .getByRole("status")
    .filter({ hasText: en.versus.finding });

  await openVersus(page);
  await press(page, en.versus.findButton);
  await expect(finding).toBeVisible();
  await expect(page).toHaveURL(/\/versus\/[A-Z]{4}$/);

  await openVersus(stranger);
  await press(stranger, en.versus.findButton);
  await expect(stranger).toHaveURL(page.url());
  await expect(finding).toBeHidden();
  await expect(versusHearts(page, "rival", RULES.startHearts)).toBeVisible();
  await expect(
    versusHearts(stranger, "rival", RULES.startHearts),
  ).toBeVisible();

  await stranger.context().close();
});
