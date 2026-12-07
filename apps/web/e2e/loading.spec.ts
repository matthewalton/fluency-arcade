import { en } from "@fluency-arcade/core/i18n/en";
import {
  type Browser,
  expect,
  type Locator,
  type Page,
} from "@playwright/test";

import { test as guest } from "./fixtures/guest";
import { test as signedIn } from "./fixtures/signedIn";

/**
 * Loading states (docs/standards.md section 3, #458): each page's skeleton
 * puts the screen's main frame where the loaded screen has it, so nothing
 * moves when the pack and the account arrive. The skeleton is the page's
 * static shell; with JavaScript off React never swaps the streamed screen
 * in, so a second browser with it off keeps the skeleton on show.
 */

/**
 * The page at `url` as its static shell paints it, in a browser like `page`'s
 * with JavaScript off. `status: false` for a fallback with no LOADING line
 * (the hub's).
 */
async function staticShell(
  page: Page,
  browser: Browser,
  url: string,
  { status = true } = {},
) {
  const {
    viewport,
    userAgent,
    deviceScaleFactor,
    isMobile,
    hasTouch,
    baseURL,
  } = guest.info().project.use;
  const context = await browser.newContext({
    viewport,
    userAgent,
    deviceScaleFactor,
    isMobile,
    hasTouch,
    baseURL,
    javaScriptEnabled: false,
  });

  await context.addCookies(await page.context().cookies());
  const shell = await context.newPage();

  await shell.goto(url);

  if (status) {
    await expect(shell.getByRole("status")).toHaveText(en.nav.loading);
  }

  // Measured in the pixel font, as the loaded page is.
  await shell.evaluate(() => document.fonts.ready);

  return shell;
}

/** The skeleton's element in `classes`: those of a loaded element that the skeleton uses too. */
async function skeletonPart(shell: Page, classes: string) {
  const selector = await shell.evaluate((list) => {
    const used = new Set(
      [...document.querySelectorAll("[inert] *")].flatMap((el) => [
        ...el.classList,
      ]),
    );

    return list
      .split(/\s+/)
      .filter((c) => used.has(c))
      .map((c) => `.${CSS.escape(c)}`)
      .join("");
  }, classes);

  expect(selector, `the skeleton has no part in "${classes}"`).not.toBe("");

  return shell.locator(`[inert] ${selector}`).first();
}

/**
 * Each of `frames` on the loaded page sits where its part sits in the
 * skeleton, as wide, to within a pixel. Heights are left out: a part may
 * grow downwards once its words arrive (the Single player card beside the
 * how-to steps) without moving anything above it.
 */
async function expectNoShift(
  page: Page,
  browser: Browser,
  url: string,
  frames: Locator[],
) {
  const loaded = [];

  for (const frame of frames) {
    await expect(frame).toBeVisible();
    loaded.push({
      box: await frame.boundingBox(),
      classes: (await frame.getAttribute("class")) ?? "",
    });
  }

  const shell = await staticShell(page, browser, url);

  for (const { box, classes } of loaded) {
    const part = await skeletonPart(shell, classes);
    const shown = await part.boundingBox();

    expect(box).not.toBeNull();
    expect(shown).not.toBeNull();

    for (const side of ["x", "y", "width"] as const) {
      const moved = Math.abs((shown?.[side] ?? 0) - (box?.[side] ?? 0));

      expect(moved, `${side} of "${classes}"`).toBeLessThanOrEqual(1);
    }
  }

  await shell.context().close();
}

guest(
  "Single player: the active card doesn't move",
  async ({ page, browser }) => {
    await page.goto("/play");
    await expect(
      page.getByRole("button", { name: en.title.play, exact: true }),
    ).toBeEnabled();

    await expectNoShift(page, browser, "/play", [
      page.getByRole("region", { name: en.modes["word-strike"] }),
    ]);
  },
);

signedIn(
  "Versus: the game grid and the settings panel don't move",
  async ({ page, browser }) => {
    await page.goto("/versus");

    await expectNoShift(page, browser, "/versus", [
      page.getByRole("radiogroup", { name: en.modesLabel }),
      page.getByRole("region", { name: en.versus.createTitle }),
    ]);
  },
);

guest(
  "Leaderboard: THIS WEEK's board doesn't move",
  async ({ page, browser }) => {
    await page.goto("/leaderboard");

    await expectNoShift(page, browser, "/leaderboard", [
      page.getByRole("link", { name: en.leaderboard.play }),
      page.getByRole("tabpanel", { name: en.leaderboard.periods.week }),
    ]);
  },
);

signedIn("Daily: BACK and the board don't move", async ({ page, browser }) => {
  await page.goto("/daily");
  await expect(
    page.getByRole("textbox", { name: en.inputLabel }),
  ).toBeVisible();

  await expectNoShift(page, browser, "/daily", [
    page.getByRole("button", { name: en.nav.back }),
    page.getByRole("heading", { name: en.daily.tag, level: 1 }).locator(".."),
  ]);
});

/** `text` is painted in the static shell: shown, and not drawn in a see-through colour. */
async function expectPainted(shell: Page, text: string) {
  const word = shell.getByText(text, { exact: true }).locator("visible=true");

  await expect(word.first()).toBeVisible();
  const colours = await word
    .first()
    .evaluate((el) => [
      getComputedStyle(el).color,
      getComputedStyle(el).webkitTextFillColor,
    ]);

  for (const colour of colours) {
    expect(colour).not.toMatch(/rgba\(.*,\s*0\)|transparent/);
  }
}

guest(
  "fixed text is in the first paint: the hub's cards and a skeleton's words (#485)",
  async ({ page, browser }) => {
    await page.goto("/");
    const hub = await staticShell(page, browser, "/", { status: false });

    await expectPainted(hub, en.nav.single);
    await expectPainted(hub, en.nav.singleLine);
    await hub.context().close();

    const single = await staticShell(page, browser, "/play");

    await expectPainted(single, en.title.play);
    await single.context().close();
  },
);

guest(
  "the hub's first paint never guesses the MULTIPLAYER card's line (#519, #418)",
  async ({ page, browser }) => {
    await page.goto("/");
    const hub = await staticShell(page, browser, "/", { status: false });

    await expectPainted(hub, en.nav.multiplayer);

    for (const line of [en.nav.multiplayerLine, en.nav.guestLine]) {
      await expect(
        hub.getByText(line, { exact: true }).locator("visible=true"),
      ).toHaveCount(0);
    }

    await hub.context().close();
  },
);

signedIn(
  "Daily: the game frame and LOADING are in the first paint (#502)",
  async ({ page, browser }) => {
    await page.goto("/");
    const shell = await staticShell(page, browser, "/daily");
    // With JavaScript off the streamed screen's own skeleton stays in Next's hidden div.
    const frame = shell.locator("[inert]").filter({ visible: true });

    await expect(frame.getByText(en.nav.back)).toBeVisible();
    await expect(frame.locator("svg").first()).toBeVisible();
    await expect(frame.locator("h1")).toHaveText(en.daily.tag);
    await expect(frame.getByText(en.nav.loading)).toBeVisible();
    await shell.context().close();
  },
);

signedIn(
  "Versus: a signed-in player's first paint has every game and never SIGN IN (#499)",
  async ({ page, browser }) => {
    await page.goto("/versus");
    await expect(
      page.getByRole("region", { name: en.versusRecord.title }),
    ).toContainText(en.versusRecord.empty);

    const shell = await staticShell(page, browser, "/versus");

    for (const game of [...Object.values(en.modes), en.versus.random]) {
      await expectPainted(shell, game.toUpperCase());
    }

    await expect(
      shell
        .getByText(en.account.signIn, { exact: true })
        .locator("visible=true"),
    ).toHaveCount(0);
    await shell.context().close();
  },
);
