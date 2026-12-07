import { RULES } from "@fluency-arcade/core/config/game";
import { en } from "@fluency-arcade/core/i18n/en";
import {
  type Browser,
  type BrowserContext,
  expect,
  type Page,
  type TestInfo,
} from "@playwright/test";

import { PACK_COOKIE } from "../../src/features/language/packCookie";
import { PACK } from "./guest";
import { expectHydrated } from "./hydration";
import { PLAYER_NAME, signInNewPlayer, test as signedIn } from "./signedIn";
import { t } from "./text";

/** Versus is for accounts only (#519): every test player shows the other their name. */
const RIVAL = PLAYER_NAME.toUpperCase();

/**
 * Another test player, signed in, in a browser of their own on the same
 * device as the test's project, who has picked `pack`. The caller closes
 * the context.
 */
export async function secondPlayerBrowser(
  browser: Browser,
  testInfo: TestInfo,
  pack = PACK,
): Promise<BrowserContext> {
  const { baseURL = "", ...device } = testInfo.project.use;
  const context = await browser.newContext({ ...device, baseURL });

  await context.addCookies([{ name: PACK_COOKIE, value: pack, url: baseURL }]);
  await signInNewPlayer(context, baseURL);

  return context;
}

/**
 * A test player who opens Versus, and `secondPlayer(pack)`: another test
 * player in their own browser (`secondPlayerBrowser`). Their browsers close
 * when the test ends, passed or failed.
 */
export const test = signedIn.extend<{
  secondPlayer: (pack?: string) => Promise<Page>;
}>({
  secondPlayer: async ({ browser }, provide, testInfo) => {
    const contexts: BrowserContext[] = [];

    await provide(async (pack = PACK) => {
      const context = await secondPlayerBrowser(browser, testInfo, pack);

      contexts.push(context);

      return context.newPage();
    });
    await Promise.all(contexts.map((c) => c.close()));
  },
});

/** From the hub, through the MULTIPLAYER card and the Multiplayer page's VERSUS door, to the Versus area. */
export async function versusFromHub(page: Page) {
  const multiplayer = page.getByRole("link", {
    name: new RegExp(en.nav.multiplayer),
  });

  await expectHydrated(multiplayer);
  await multiplayer.click();
  await expect(page).toHaveURL("/multiplayer");
  const versus = page.getByRole("link", { name: new RegExp(en.nav.versus) });

  await expectHydrated(versus);
  await versus.click();
  await expect(page).toHaveURL("/versus");
}

/** Opens the Versus area from the hub. */
export async function openVersus(page: Page) {
  await page.goto("/");
  await versusFromHub(page);
}

/** Presses one of the Versus area's buttons once it works. */
export async function press(page: Page, name: string) {
  const button = page.getByRole("button", { name, exact: true });

  await expectHydrated(button);
  await button.click();
}

/** A player's own hearts, or the rival's, showing `n` left. */
export const versusHearts = (page: Page, who: "you" | "rival", n: number) =>
  page.getByRole("img", {
    name: t("heartsAria", {
      who: who === "you" ? en.you : RIVAL,
      n,
      max: RULES.startHearts,
    }),
    exact: true,
  });

/** Game over, as this player sees it. */
export const versusOver = (page: Page) =>
  page.getByRole("status").filter({ hasText: en.versus.roundsWon });

/** The heading over the duel, once both players are in. */
export const duelHeading = (page: Page, minigame: string) =>
  page.getByRole("heading", { level: 1, name: minigame });

/** What the losing player's game over says. */
export const rivalWins = t("versus.rivalWins", { rival: RIVAL });
