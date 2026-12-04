import { expect, type Page, test } from "@playwright/test";

import { PACK_COOKIE } from "../src/features/language/packCookie";
import { strings } from "../src/i18n/strings";

/**
 * The language the tests' guest has already picked, so `/` is the hub. Its
 * answers are typed with a keyboard of its own, so a duel opens with the
 * one-time keyboard tip, which `startWordStrike` closes.
 */
const PACK = "ko-en";

test.beforeEach(async ({ context }) => {
  await context.addCookies([
    { name: PACK_COOKIE, value: PACK, domain: "localhost", path: "/" },
  ]);
});

/** True when the page is wider than the screen, so it scrolls sideways. */
const scrollsSideways = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );

const wordStrike = (page: Page) =>
  page.getByRole("region", { name: strings.modes["word-strike"] });

/** Starts a Word Strike duel from Single player, the answer input ready. */
async function startWordStrike(page: Page) {
  await wordStrike(page)
    .getByRole("button", { name: strings.title.play })
    .click();
  await page.getByRole("button", { name: strings.start }).click();
  // PACK's one-time keyboard tip comes first.
  await page.getByRole("button", { name: strings.keyboardTip.done }).click();
  await expect(page.getByRole("textbox")).toBeEnabled();
}

test("Word Strike fits above the phone keyboard", async ({ page }) => {
  await page.goto("/play");
  await startWordStrike(page);

  // An iPhone keyboard: the visible part of the page shrinks to 370px and
  // Safari pans it 200px down; the layout viewport stays at full height.
  const visible = { top: 200, height: 370 };

  await page.evaluate(({ top, height }) => {
    const vv = window.visualViewport;

    if (!vv) {
      throw new Error("No visualViewport");
    }

    Object.defineProperty(vv, "height", { get: () => height });
    Object.defineProperty(vv, "offsetTop", { get: () => top });
    vv.dispatchEvent(new Event("resize"));
    vv.dispatchEvent(new Event("scroll"));
  }, visible);

  const answer = page.getByRole("textbox");
  const modeBar = page
    .getByRole("button", { name: strings.menuAria })
    .locator("..");

  // The duel re-lays itself out on the next render, so both are polled.
  await expect
    .poll(async () => {
      const box = await answer.boundingBox();

      return box ? box.y + box.height : Infinity;
    })
    .toBeLessThanOrEqual(visible.top + visible.height);
  await expect
    .poll(async () => (await modeBar.boundingBox())?.y ?? -Infinity)
    .toBeGreaterThanOrEqual(visible.top);
});

test("the hub shows Stik's strip and SINGLE PLAYER on the first screen", async ({
  page,
}) => {
  await page.goto("/");
  const coach = page
    .getByRole("status")
    .filter({ hasText: strings.coach.guest })
    .locator("..");
  const single = page.getByRole("link", { name: strings.nav.single });

  await expect(coach).toBeInViewport({ ratio: 1 });
  await expect(single).toBeInViewport({ ratio: 1 });
});

test("no screen scrolls sideways", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("link", { name: strings.nav.single }),
  ).toBeVisible();
  expect(await scrollsSideways(page)).toBe(false);

  await page.goto("/play");
  await expect(wordStrike(page)).toBeVisible();
  expect(await scrollsSideways(page)).toBe(false);

  await startWordStrike(page);
  expect(await scrollsSideways(page)).toBe(false);
});
