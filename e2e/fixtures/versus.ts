import {
  type Browser,
  expect,
  type Page,
  type TestInfo,
} from "@playwright/test";

import { RULES } from "../../src/config/game";
import { PACK_COOKIE } from "../../src/features/language/packCookie";
import { en } from "../../src/i18n/en";
import { PACK } from "./guest";
import { expectHydrated } from "./hydration";
import { t } from "./text";

/**
 * Versus runs through Ably (ADR 0012), with Ably's dev key. CI gets it from
 * the ABLY_API_KEY secret, and a local run's server reads `.env.local`.
 */
export const noAblyKey = Boolean(process.env.CI) && !process.env.ABLY_API_KEY;
export const NO_ABLY_KEY_REASON =
  "Versus needs the ABLY_API_KEY repository secret (Ably's dev key)";

/** Every guest is GUEST to the other player. */
const RIVAL = en.versus.guest;

/**
 * A second guest in their own browser, on the same device as the test's
 * project, who has picked `pack`.
 */
export async function secondGuest(
  browser: Browser,
  testInfo: TestInfo,
  pack = PACK,
) {
  const { baseURL, ...device } = testInfo.project.use;
  const context = await browser.newContext({ ...device, baseURL });

  await context.addCookies([{ name: PACK_COOKIE, value: pack, url: baseURL }]);

  return context.newPage();
}

/** Opens the Versus area from the hub. */
export async function openVersus(page: Page) {
  const versus = page.getByRole("link", { name: new RegExp(en.nav.versus) });

  await page.goto("/");
  await expectHydrated(versus);
  await versus.click();
  await expect(page).toHaveURL("/versus");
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
