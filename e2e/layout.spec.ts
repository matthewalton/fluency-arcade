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

/** The lines a piece of text is laid out on, from its line boxes' tops. */
const textLines = (page: Page, selector: string) =>
  page.locator(selector).evaluate((el) => {
    const range = document.createRange();

    range.selectNodeContents(el);

    return new Set([...range.getClientRects()].map((r) => Math.round(r.top)))
      .size;
  });

test("the game header stays on one line at 360px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/play");
  const name = strings.modes["sentence-building"] ?? "";

  // The longest minigame name. A phone swipes the carousel; its NEXT button
  // is there only for a keyboard.
  const card = page.getByRole("region", { name });

  while (!(await card.isVisible())) {
    await page.getByRole("button", { name: strings.title.next }).press("Enter");
  }

  // The carousel slides; PLAY is clicked once the card has stopped in view.
  await expect(card).toBeInViewport({ ratio: 1 });
  await card.getByRole("button", { name: strings.title.play }).click();
  await expect(page.getByRole("button", { name: strings.start })).toBeVisible();

  const plate = page.getByRole("main").getByRole("heading", { level: 1 });

  await expect(plate).toHaveText(name.toUpperCase());
  expect(await textLines(page, "main h1")).toBe(1);

  // BACK, Stik's slot and the sound button share the bar's one row.
  const back = await page
    .getByRole("button", { name: strings.menuAria })
    .boundingBox();
  const sound = await page
    .getByRole("button", { name: strings.sound.buttonAria })
    .boundingBox();

  expect(back?.y).toBe(sound?.y);
  expect(await scrollsSideways(page)).toBe(false);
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
