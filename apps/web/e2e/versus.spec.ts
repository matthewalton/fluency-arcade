import { RULES } from "@fluency-arcade/core/config/game";
import { acceptedTargets } from "@fluency-arcade/core/game/minigames/word-strike/wordStrikeRounds";
import { en } from "@fluency-arcade/core/i18n/en";
import { withoutClarifier } from "@fluency-arcade/core/lib/matching";
import { listPacks, loadPack } from "@fluency-arcade/core/packs/index";
import { expect, type Page, type TestInfo } from "@playwright/test";

import { PACK_COOKIE } from "../src/features/language/packCookie";
import { answersTo, targetFor } from "./fixtures/answers";
import { prompt } from "./fixtures/duel";
import { expectHydrated } from "./fixtures/hydration";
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
 * other, both signed in: Versus is for accounts only (#519). Each test waits
 * on what each player sees of the room.
 */
const WORD_STRIKE = en.modes["word-strike"];

/**
 * `winner` answers every round right first (`answer`: a right answer to the
 * prompt), breaking a heart of `loser`'s each time, up to game over.
 */
async function playToWin(winner: Page, loser: Page, answer = targetFor) {
  const input = winner.getByRole("textbox", { name: en.inputLabel });
  const go = winner.getByRole("button", { name: en.go });
  let last = "";

  for (let left = RULES.startHearts - 1; left >= 0; left--) {
    // The next round's word.
    await expect(prompt(winner)).not.toHaveText(last);
    await expect(go).toBeEnabled();
    last = await prompt(winner).innerText();
    await input.fill(answer(last));
    await go.click();
    await expect(versusHearts(winner, "rival", left)).toBeVisible();
    await expect(versusHearts(loser, "you", left)).toBeVisible();
  }
}

test("two players play a room joined by its code, then a rematch", async ({
  page,
  secondPlayer,
}) => {
  // Two signed-in browsers, a whole match, then a rematch: past 30s on CI.
  test.slow();
  const rival = await secondPlayer();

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

  // The friend pastes the code in, with the space a chat app adds in front (#720).
  await openVersus(rival);
  const codeBox = rival.getByRole("textbox", { name: en.versus.codeLabel });

  await expectHydrated(codeBox);
  await codeBox.fill(` ${code}`);
  await expect(codeBox).toHaveValue(code);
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

test("a player takes another player's open room with FIND OPPONENT, and the win moves both ratings", async ({
  page,
  secondPlayer,
}, testInfo) => {
  // Two signed-in browsers, each loading the hub, and a whole match: past 30s on a CI phone.
  test.slow();
  const pack = openRoomPack(testInfo);
  const stranger = await secondPlayer(pack);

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

  // A rated match: both new accounts start at 1200, and the win moves each by 16.
  const content = await loadPack(pack);

  await playToWin(page, stranger, (prompt) =>
    withoutClarifier(acceptedTargets(content, prompt).at(0) ?? ""),
  );
  await expect(versusOver(page)).toBeVisible();

  for (const [player, rating] of [
    [page, 1216],
    [stranger, 1184],
  ] as const) {
    // Straight to the Versus area: walking there from the hub, twice, ran past the time on a CI phone.
    await player.goto("/versus");
    await expect(
      player.getByRole("region", { name: en.versusRecord.title }),
    ).toContainText(t("versusArea.rating", { n: rating }), { timeout: 15_000 });
  }
});

test("Versus is people only: no PLAYER | BOT switch, and no bot game page (#525)", async ({
  page,
}) => {
  // Straight to the Versus area: a client navigation from the hub could still
  // be settling when the next goto starts, which WebKit reports as interrupted.
  await page.goto("/versus");
  await expect(
    page.getByRole("button", { name: en.versus.findButton }),
  ).toBeVisible();
  await expect(page.getByRole("radio", { name: "BOT" })).toHaveCount(0);

  await page.goto("/versus/bot");
  await expect(page.getByText(en.notFound.body)).toBeVisible();
  await expect(page).toHaveTitle(
    new RegExp(`^${escapeRegExp(en.notFound.pageTitle)}`),
  );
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

test("a Versus win goes on the record", async ({ page, secondPlayer }) => {
  // Two browsers and a whole match.
  test.slow();
  const rival = await secondPlayer();

  await page.goto("/versus");
  await page.getByRole("button", { name: en.versus.createButton }).click();

  const code = await roomCode(page);

  await rival.goto("/versus");
  const codeBox = rival.getByRole("textbox", { name: en.versus.codeLabel });

  // Typed before React owns the field, the code is lost and JOIN stays off.
  await expectHydrated(codeBox);
  await codeBox.fill(code);
  await rival.getByRole("button", { name: en.versus.joinButton }).click();

  // The player answers first every round; the rival never does.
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

  const record = page.getByRole("region", { name: en.versusRecord.title });

  // Back with the browser's back button: the router still holds the Versus area read before the match (#499).
  await page.goBack();
  await expect(page).toHaveURL("/versus");
  await expect(record).toContainText(t("versusArea.wins", { n: 1 }));

  // And again by BACK to the Multiplayer page and its VERSUS door.
  await page.getByRole("link", { name: en.nav.backAria, exact: true }).click();
  await expect(page).toHaveURL("/multiplayer");
  await page.getByRole("link", { name: new RegExp(en.nav.versus) }).click();
  await expect(page).toHaveURL("/versus");
  await expect(record).toContainText(t("versusArea.wins", { n: 1 }));
  await expect(record).toContainText(t("versusArea.losses", { n: 0 }));
  // No draw, so the tally stops after the losses.
  await expect(record).not.toContainText(t("versusArea.draws", { n: 0 }));
  // A room made by CREATE ROOM is never rated.
  await expect(record).toContainText(t("versusArea.rating", { n: 1200 }));
});
