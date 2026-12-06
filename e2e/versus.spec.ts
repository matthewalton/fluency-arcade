import { expect, type Page, type TestInfo } from "@playwright/test";

import { BOTS, RULES, VERSUS } from "../src/config/game";
import { PACK_COOKIE } from "../src/features/language/packCookie";
import { en } from "../src/i18n/en";
import { listPacks } from "../src/packs";
import { answersTo, targetFor } from "./fixtures/answers";
import { prompt } from "./fixtures/duel";
import { PACK } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";
import { test as signedIn } from "./fixtures/signedIn";
import { escapeRegExp, t } from "./fixtures/text";
import {
  duelHeading,
  openVersus,
  press,
  rivalWins,
  test,
  versusHearts,
  versusOver,
} from "./fixtures/versus";

/**
 * Two players, each in their own browser, play Word Strike against each
 * other: two guests, then a test player against a guest. Each test waits on
 * what each player sees of the room.
 */
const WORD_STRIKE = en.modes["word-strike"];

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
  secondGuest,
  isMobile,
}) => {
  test.slow(
    isMobile,
    "Two browsers, a whole match, then a rematch: past 30s on a CI phone",
  );
  const rival = await secondGuest();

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
});

/**
 * Open rooms pair strangers learning the same pack, so each worker running
 * this test learns its own pack: tests running side by side (both projects,
 * or a repeat) can't take each other's room.
 */
function openRoomPack(testInfo: TestInfo) {
  const pack = listPacks().at(testInfo.parallelIndex);

  if (!pack) {
    throw new Error(
      `Only ${listPacks().length} workers can run FIND OPPONENT side by side: run with fewer (--workers)`,
    );
  }

  return pack.id;
}

test("a guest takes another guest's open room with FIND OPPONENT", async ({
  page,
  secondGuest,
}, testInfo) => {
  const pack = openRoomPack(testInfo);
  const stranger = await secondGuest(pack);

  await page
    .context()
    .addCookies([
      { name: PACK_COOKIE, value: pack, url: testInfo.project.use.baseURL },
    ]);
  const finding = page
    .getByRole("status")
    .filter({ hasText: en.versus.finding });

  const playBot = page.getByRole("link", { name: en.versus.playBot });

  await page.clock.install();
  await openVersus(page);
  await press(page, en.versus.findButton);
  await expect(finding).toBeVisible();
  await expect(page).toHaveURL(/\/versus\/[A-Z]{4}$/);

  // PLAY A BOT shows after a while; the search goes on.
  await page.clock.fastForward(VERSUS.botOfferMs);
  await expect(playBot).toBeVisible();

  await openVersus(stranger);
  await press(stranger, en.versus.findButton);
  await expect(stranger).toHaveURL(page.url());
  await expect(finding).toBeHidden();
  await expect(playBot).toBeHidden();
  await expect(versusHearts(page, "rival", RULES.startHearts)).toBeVisible();
  await expect(
    versusHearts(stranger, "rival", RULES.startHearts),
  ).toBeVisible();
});

test("FIND OPPONENT offers PLAY A BOT after a while, a bot game with the same settings (#397)", async ({
  page,
  secondGuest,
}, testInfo) => {
  const pack = openRoomPack(testInfo);

  await page
    .context()
    .addCookies([
      { name: PACK_COOKIE, value: pack, url: testInfo.project.use.baseURL },
    ]);
  const playBot = page.getByRole("link", { name: en.versus.playBot });

  await page.clock.install();
  await openVersus(page);
  await page.getByRole("radio", { name: en.difficulty.names.hard }).click();
  await press(page, en.versus.findButton);
  await expect(
    page.getByRole("status").filter({ hasText: en.versus.finding }),
  ).toBeVisible();
  await expect(playBot).toHaveCount(0);

  await expect(page).toHaveURL(/\/versus\/[A-Z]{4}$/);
  const left = page.url();

  await page.clock.fastForward(VERSUS.botOfferMs);
  await playBot.click();
  await expect(page).toHaveURL(
    /\/versus\/bot\?bot=sage&game=word-strike&direction=toTarget$/,
  );
  await expect(
    page.getByRole("heading", { level: 1, name: new RegExp(BOTS.sage.name) }),
  ).toBeVisible();

  // The room it left is closed: the next searcher opens a room of their own.
  const stranger = await secondGuest(pack);

  await openVersus(stranger);
  await press(stranger, en.versus.findButton);
  await expect(stranger).toHaveURL(/\/versus\/[A-Z]{4}$/);
  await expect(
    stranger.getByRole("status").filter({ hasText: en.versus.finding }),
  ).toBeVisible();
  expect(stranger.url()).not.toBe(left);
  // CANCEL, so no later search finds this room.
  await stranger.getByRole("link", { name: en.versus.cancel }).click();
  await expect(stranger).toHaveURL("/versus");
});

/** The waiting room's code, read from its letters. */
async function roomCode(page: Page) {
  const label = t("versus.codeAria", { letters: "" });
  const code = page.getByRole("img", {
    name: new RegExp(`^${escapeRegExp(label)}`),
  });
  const name = (await code.getAttribute("aria-label")) ?? "";

  return name.replace(label, "").replaceAll(" ", "");
}

/** The rival: a guest in a browser of their own, closed when the test ends, pass or fail. */
const versus = signedIn.extend<{ rival: Page }>({
  rival: [
    async ({ browser, baseURL }, use) => {
      const context = await browser.newContext({ baseURL });

      await context.addCookies([
        { name: PACK_COOKIE, value: PACK, url: baseURL },
      ]);
      await use(await context.newPage());
      await context.close();
    },
    { scope: "test" },
  ],
});

versus(
  "a Versus win against a guest goes on the record",
  async ({ page, rival }) => {
    // Two browsers and a whole match.
    versus.slow();
    await page.goto("/versus");
    await page.getByRole("button", { name: en.versus.createButton }).click();

    const code = await roomCode(page);

    await rival.goto("/versus");
    const codeBox = rival.getByRole("textbox", { name: en.versus.codeLabel });

    // Typed before React owns the field, the code is lost and JOIN stays off.
    await expectHydrated(codeBox);
    await codeBox.fill(code);
    await rival.getByRole("button", { name: en.versus.joinButton }).click();

    // The signed-in player answers first every round; the guest never does.
    const input = page.getByRole("textbox", { name: en.inputLabel });
    const go = page.getByRole("button", { name: en.go });
    let asked = "";

    for (let round = 0; round < RULES.startHearts; round++) {
      await expect(go).toBeEnabled();
      await expect(prompt(page)).not.toHaveText(asked);
      asked = await prompt(page).innerText();
      await input.fill(answersTo(asked)[0]);
      await go.click();
    }

    await expect(page.getByText(en.versus.youWin)).toBeVisible();

    await page.goto("/versus");

    const record = page.getByRole("region", { name: en.versusRecord.title });

    await expect(record).toContainText(t("versusArea.wins", { n: 1 }));
    await expect(record).toContainText(t("versusArea.losses", { n: 0 }));
  },
);
