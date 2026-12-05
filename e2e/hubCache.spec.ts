import { expect, type Page } from "@playwright/test";

import { RULES } from "../src/config/game";
import { PACK_COOKIE } from "../src/features/language/packCookie";
import { en } from "../src/i18n/en";
import { ko } from "../src/i18n/ko";
import { playToGameOver, startDuel } from "./fixtures/duel";
import { PACK, test } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";
import { PLAYER_NAME, test as signedIn } from "./fixtures/signedIn";
import { t } from "./fixtures/text";

/**
 * The hub stays in the browser's router cache on the way back in the same
 * language (#471): no request for its data, and no fallback on the way.
 */

/** English for Korean speakers: its hub is in Korean, so the new pack shows on the hub itself. */
const OTHER = /한국어 사용자용/;

/**
 * Counts what a return to the hub would show if it loaded again: requests
 * for its page data (prefetches aside) and renders of a page fallback, whose
 * words are held in place by the `shellText` class (CSS Modules keep the
 * name inside the hashed class).
 */
async function watchHubLoads(page: Page) {
  const loads: string[] = [];

  page.on("request", (r) => {
    const url = new URL(r.url());
    const headers = r.headers();

    if (
      url.pathname === "/" &&
      "rsc" in headers &&
      !("next-router-prefetch" in headers)
    ) {
      loads.push(r.url());
    }
  });
  await page.evaluate(() => {
    const seen = { fallback: false };

    new MutationObserver(() => {
      seen.fallback ||= document.querySelector("[class*=shellText]") != null;
    }).observe(document.body, { subtree: true, childList: true });
    Object.assign(window, { e2eHubSeen: seen });
  });

  return {
    loads,
    fallbackSeen: () =>
      page.evaluate(
        () =>
          (window as unknown as { e2eHubSeen: { fallback: boolean } })
            .e2eHubSeen.fallback,
      ),
  };
}

const single = (page: Page) =>
  page.getByRole("link", { name: new RegExp(en.nav.single) });

async function openLanguageStep(page: Page) {
  const logo = page.getByRole("link", { name: /choose another language/ });

  await expectHydrated(logo);
  await logo.click();
  await expect(
    page.getByRole("heading", { name: en.nav.languageHeading }),
  ).toBeVisible();
}

test("the hub shows at once on the way back in the same language", async ({
  page,
}) => {
  await page.goto("/");
  await expectHydrated(single(page));
  const hub = await watchHubLoads(page);

  // Back from the language step.
  await openLanguageStep(page);
  await page.getByRole("link", { name: en.nav.backAria }).click();
  await expect(single(page)).toBeVisible();

  // The same language picked again.
  await openLanguageStep(page);
  const continueButton = page.getByRole("button", { name: en.nav.continue });

  await expectHydrated(continueButton);
  await continueButton.click();
  await expect(page).toHaveURL("/");
  await expect(single(page)).toBeVisible();

  // Back from an area.
  await single(page).click();
  await expect(page).toHaveURL("/play");
  await page.getByRole("link", { name: en.nav.backAria }).click();
  await expect(single(page)).toBeVisible();

  expect(hub.loads).toEqual([]);
  expect(await hub.fallbackSeen()).toBe(false);
});

test("another language loads the hub again, in the new pack", async ({
  page,
  context,
  baseURL,
}) => {
  await page.goto("/");
  await expectHydrated(single(page));
  await openLanguageStep(page);
  await expect(page.getByRole("radio", { name: /SPANISH/ })).toBeChecked();
  await page.getByRole("radio", { name: OTHER }).click();
  const choice = page.waitForResponse(
    async (r) =>
      (await r.headerValue("set-cookie"))?.includes(PACK_COOKIE) === true,
  );

  await page.getByRole("button", { name: en.nav.continue }).click();
  const cookie = (await (await choice).headerValue("set-cookie")) ?? "";
  const chosen = /=([^;]+)/.exec(cookie)?.[1];

  expect(chosen).toBeDefined();
  expect(chosen).not.toBe(PACK);
  await expect(page).toHaveURL("/");
  // The new pack's hub comes from the server, in the response that set it.
  await expect(
    page.getByRole("link", { name: new RegExp(ko.nav.single) }),
  ).toBeVisible();

  // WebKit drops a Secure cookie over http://localhost, where the tests run
  // (players are on https), so it gets the cookie the server sent.
  if (
    (await context.cookies()).find((c) => c.name === PACK_COOKIE)?.value !==
    chosen
  ) {
    await context.addCookies([
      { name: PACK_COOKIE, value: chosen ?? "", url: baseURL },
    ]);
  }

  // A fresh load: WebKit's prefetches were made before it had the cookie.
  await page.goto("/language");
  await expect(page.getByRole("radio", { name: OTHER })).toBeChecked();
});

/** The account menu's Wordbook row's label, which names the missed count; empty with none. */
async function missedRow(page: Page) {
  const account = page.getByRole("button", {
    name: t("account.accountAria", { name: PLAYER_NAME }),
  });

  await expectHydrated(account);
  await account.click();
  const row = page.getByRole("menuitem", { name: /^wordbook/i });
  const name = (await row.getAttribute("aria-label")) ?? "";

  await page.keyboard.press("Escape");

  return name;
}

signedIn(
  "a finished game clears the cached hub, so it shows the game's misses",
  async ({ page }) => {
    await page.goto("/");
    await expectHydrated(single(page));
    const before = await missedRow(page);

    expect(before).toBe("");

    // From the hub, as a player gets there; the fuse runs out on every heart.
    await startDuel(page, en.modes["word-strike"]);
    await playToGameOver(page, RULES.startHearts);
    await page.getByRole("button", { name: /Back to the menu/ }).click();
    await expect(page).toHaveURL("/play");
    await page.getByRole("link", { name: en.nav.backAria }).click();
    await expect(single(page)).toBeVisible();

    await expect.poll(() => missedRow(page)).toMatch(/missed word/);
  },
);
