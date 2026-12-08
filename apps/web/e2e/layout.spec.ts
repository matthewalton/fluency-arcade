import { RULES } from "@fluency-arcade/core/config/game";
import type { RoomView } from "@fluency-arcade/core/features/versus/versus";
import { en, type InterfaceText } from "@fluency-arcade/core/i18n/en";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { createTranslator } from "next-intl";

import { PACK_COOKIE } from "../src/features/language/packCookie";
import { expectHydrated } from "./fixtures/hydration";
import { test as signedIn } from "./fixtures/signedIn";

const messages: InterfaceText = en;
const t = createTranslator({ locale: "en", messages });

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
  page.getByRole("region", { name: en.modes["word-strike"] });

/** Stik's strip on the hub, with a guest's tip. */
const hubCoach = (page: Page) =>
  page.getByRole("status").filter({ hasText: en.coach.guest }).locator("..");

/** Starts a Word Strike duel from Single player, the answer input ready. */
async function startWordStrike(page: Page) {
  await wordStrike(page).getByRole("button", { name: en.title.play }).click();
  await page.getByRole("button", { name: en.start }).click();
  // PACK's one-time keyboard tip comes first.
  await page.getByRole("button", { name: en.keyboardTip.done }).click();
  await expect(page.getByRole("textbox")).toBeEnabled();
}

/**
 * An iPhone keyboard: the visible part of the page shrinks to 370px and
 * Safari pans it 200px down; the layout viewport stays at full height.
 */
const KEYBOARD_UP = { top: 200, height: 370 };

/**
 * Safari rubber-banding at the end of a scroll: the visible part keeps its
 * full height and is reported 90px down.
 */
const BOUNCE = { top: 90, height: 844 };

async function moveViewport(page: Page, area: typeof KEYBOARD_UP) {
  await page.evaluate(({ top, height }) => {
    const vv = window.visualViewport;

    if (!vv) {
      throw new Error("No visualViewport");
    }

    Object.defineProperty(vv, "height", { get: () => height });
    Object.defineProperty(vv, "offsetTop", { get: () => top });
    vv.dispatchEvent(new Event("resize"));
    vv.dispatchEvent(new Event("scroll"));
  }, area);
}

/** The game re-lays itself out on the next render, so both edges are polled. */
async function expectAboveKeyboard(page: Page, bottom: Locator) {
  const modeBar = page.getByRole("button", { name: en.menuAria }).locator("..");

  await expect
    .poll(async () => {
      const box = await bottom.boundingBox();

      return box ? box.y + box.height : Infinity;
    })
    .toBeLessThanOrEqual(KEYBOARD_UP.top + KEYBOARD_UP.height);
  await expect
    .poll(async () => (await modeBar.boundingBox())?.y ?? -Infinity)
    .toBeGreaterThanOrEqual(KEYBOARD_UP.top);
}

test("a phone's corner menu turns sound off, and a duel's sound button shows it", async ({
  page,
}) => {
  await page.goto("/");
  const corner = page.getByRole("button", { name: en.account.guestMenuAria });
  const soundButton = page.getByRole("button", { name: en.sound.buttonAria });

  // The phone's top bar has one corner button; SOUND is in its menu.
  await expect(corner).toBeVisible();
  await expect(soundButton).toBeHidden();
  await expectHydrated(corner);
  await corner.click();

  const sound = page.getByRole("menuitemcheckbox", { name: en.sound.menu });

  await expect(sound).toBeChecked();
  await sound.click();
  // The menu stays open, showing the change.
  await expect(sound).not.toBeChecked();

  await page.goto("/play");
  await startWordStrike(page);
  await expect(soundButton).toHaveAttribute("aria-pressed", "false");
  await soundButton.click();
  await expect(soundButton).toHaveAttribute("aria-pressed", "true");
});

test("Word Strike fits above the phone keyboard", async ({ page }) => {
  await page.goto("/play");
  await startWordStrike(page);
  await moveViewport(page, KEYBOARD_UP);
  await expectAboveKeyboard(page, page.getByRole("textbox"));
});

test("A duel stays put when Safari bounces with no keyboard", async ({
  page,
}) => {
  const modeBar = page.getByRole("button", { name: en.menuAria }).locator("..");

  await page.goto("/play");
  await startWordStrike(page);

  await expect(modeBar).toBeVisible();

  const before = (await modeBar.boundingBox())?.y;

  expect(before).toBeDefined();

  await moveViewport(page, BOUNCE);
  // Give the page a render to follow the bounce, as it did before #424.
  await page.evaluate(
    () =>
      new Promise((done) =>
        requestAnimationFrame(() => requestAnimationFrame(done)),
      ),
  );
  expect((await modeBar.boundingBox())?.y).toBe(before);
});

/** The longest meaning in the packs (ja-en): it wraps to two lines on a phone (#658). */
const LONGEST_MEANING = "thanks for the food (before eating)";

/**
 * The first two Wordbies' word tags, top and bottom on the page, read in one
 * go since they walk; the scene's top and bottom come first. Both are given
 * the longest meaning first, so the tags are as tall as they get.
 */
const wordbieTags = (page: Page) =>
  page
    .getByRole("list", { name: en.wordbies.sceneAria })
    .evaluate((scene, meaning) => {
      const box = (el: Element | null) => {
        const r = el?.getBoundingClientRect();

        return r ? { top: r.top, bottom: r.bottom } : null;
      };
      const tags = [...scene.children]
        .slice(0, 2)
        .map((walker) => walker.firstElementChild);

      tags.forEach((tag) => {
        if (tag) {
          tag.textContent = meaning;
        }
      });

      return [box(scene), ...tags.map(box)];
    }, LONGEST_MEANING);

test("Wordbies' close word tags stay apart and in the scene above the phone keyboard, long meanings too", async ({
  page,
}) => {
  await page.goto("/wordbies");
  await page.getByRole("button", { name: en.start }).click();
  // PACK's one-time keyboard tip comes first.
  await page.getByRole("button", { name: en.keyboardTip.done }).click();
  await moveViewport(page, KEYBOARD_UP);

  // The second sets off close behind the first, so its tag takes the next level.
  await expect
    .poll(async () => {
      const [scene, first, second] = await wordbieTags(page);

      return (
        scene != null &&
        first != null &&
        second != null &&
        (first.bottom <= second.top || second.bottom <= first.top) &&
        [first, second].every(
          (tag) => tag.top >= scene.top && tag.bottom <= scene.bottom,
        )
      );
    })
    .toBe(true);
});

/**
 * Waits for the carousel to stop sliding to `card`: no transform transition
 * left on the card or the track around it. It slides in steps
 * (steps() in CSS), so Playwright can take it as still between two steps and
 * press PLAY there; the next step moves PLAY off the pointer before the
 * release, and the press never plays (#433).
 */
async function expectCardStill(card: Locator) {
  await expect
    .poll(() =>
      card.evaluate(
        (el) =>
          document
            .getAnimations()
            .filter(
              (a) =>
                a instanceof CSSTransition &&
                a.transitionProperty === "transform" &&
                a.effect instanceof KeyframeEffect &&
                a.effect.target?.contains(el) === true,
            ).length,
      ),
    )
    .toBe(0);
}

test("Typing race's text fits above the phone keyboard", async ({ page }) => {
  const name = en.modes["typing-race"];

  const card = page.getByRole("region", { name });

  await page.goto("/play");
  // Its card is off screen in the carousel: choose it as a tap on its edge would,
  // again until it takes, since a tap before hydration does nothing.
  await expect(async () => {
    if (!(await card.isVisible())) {
      await page
        .getByRole("button", { name: t("title.choose", { name }) })
        .dispatchEvent("click", undefined, { timeout: 1000 });
    }

    await expect(card).toBeVisible({ timeout: 1000 });
  }).toPass();
  await expectCardStill(card);
  await card.getByRole("button", { name: en.title.play }).click();
  await page.getByRole("button", { name: en.start }).click();
  await page.getByRole("button", { name: en.keyboardTip.done }).click();
  await expect(
    page.getByRole("textbox", { name: en.race.inputLabel }),
  ).toBeEditable();
  await moveViewport(page, KEYBOARD_UP);
  // The text board ends where the play area does: the last line shown.
  await expectAboveKeyboard(
    page,
    page.locator("label").filter({ hasText: en.race.textLabel }),
  );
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
  const name = en.modes["sentence-building"];

  // The longest minigame name. A phone swipes the carousel; its NEXT button
  // is there only for a keyboard.
  const card = page.getByRole("region", { name });

  while (!(await card.isVisible())) {
    await page.getByRole("button", { name: en.title.next }).press("Enter");
  }

  // The carousel slides; PLAY is clicked once the card has stopped.
  await expectCardStill(card);
  await card.getByRole("button", { name: en.title.play }).click();
  await expect(page.getByRole("button", { name: en.start })).toBeVisible();

  const plate = page.getByRole("main").getByRole("heading", { level: 1 });

  await expect(plate).toHaveText(name.toUpperCase());
  expect(await textLines(page, "main h1")).toBe(1);

  // BACK, Stik's slot and the sound button share the bar's one row.
  const back = await page
    .getByRole("button", { name: en.menuAria })
    .boundingBox();
  const sound = await page
    .getByRole("button", { name: en.sound.buttonAria })
    .boundingBox();

  expect(back?.y).toBe(sound?.y);
  expect(await scrollsSideways(page)).toBe(false);
});

/** A versus room mid-match in Sentence building, the longest name. The room isn't in the database, so its poll is answered here. */
const versusRoom = (code: string): RoomView => {
  const now = Date.now();

  return {
    ok: true,
    seat: "p1",
    snapshot: {
      code,
      packId: PACK,
      minigame: "sentence-building",
      direction: "toTarget",
      difficulty: "normal",
      raceText: "words",
      random: null,
      open: false,
      played: { minigame: "sentence-building", direction: "toTarget" },
      players: { p1: { name: null }, p2: { name: null } },
      rounds: [
        {
          n: 1,
          round: {
            itemId: "e2e",
            promptId: "e2e",
            tier: 1,
            promptKind: "toTarget",
            prompt: { text: "I drink coffee", lang: "en", dir: "ltr" },
            answerLang: {
              code: "ko",
              dir: "ltr",
              name: "Korean",
              script: "hangul",
            },
            options: ["저는", "커피를", "마셔요"],
            edges: { start: "", end: "." },
          },
          fuseMs: 60_000,
          startsAt: now - 1000,
          deadline: now + 59_000,
          answered: [],
          result: null,
        },
      ],
      hearts: { p1: 3, p2: 3 },
      winner: null,
      draw: false,
      forfeit: null,
      match: 1,
      settingsChanges: 0,
      rematch: [],
      left: [],
      seq: 1,
      serverNow: now,
    },
  };
};

// Versus is for accounts only (#519), so the room's page needs a signed-in player.
signedIn("the versus header stays on one line at 360px", async ({ page }) => {
  const code = "TKQX";

  await page.setViewportSize({ width: 360, height: 740 });
  // This tab already holds PLAYER 1's seat.
  await page.addInitScript((key) => {
    sessionStorage.setItem(key, "e2e-seat");
  }, `word-duel:versus:${code}`);
  await page.route(`**/api/versus/${code}`, (route) =>
    route.fulfill({ json: versusRoom(code) }),
  );
  await page.goto(`/versus/${code}`);

  const name = en.modes["sentence-building"];
  const plate = page.getByRole("main").getByRole("heading", { level: 1 });

  // Only the minigame's name, with no VERSUS in front.
  await expect(plate).toHaveText(name.toUpperCase());
  expect(await textLines(page, "main h1")).toBe(1);

  // BACK, the room code and the sound button share the bar's one row.
  const back = page.getByRole("link", { name: en.menuAria });
  const room = page.getByText(code, { exact: true });
  const sound = page.getByRole("button", { name: en.sound.buttonAria });

  await expect(room).toBeVisible();
  expect(await textLines(page, `text=${code}`)).toBe(1);
  expect((await back.boundingBox())?.y).toBe((await sound.boundingBox())?.y);
  expect(await scrollsSideways(page)).toBe(false);
});

test("the hub shows Stik's strip and SINGLE PLAYER on the first screen", async ({
  page,
}) => {
  await page.goto("/");
  const coach = hubCoach(page);
  const single = page.getByRole("link", { name: en.nav.single });

  await expect(coach).toBeInViewport({ ratio: 1 });
  await expect(single).toBeInViewport({ ratio: 1 });
});

test("Stik's SIGN IN on the hub's strip opens sign-in", async ({ page }) => {
  await page.goto("/");
  const coach = hubCoach(page);

  // The button takes taps once the tip has finished typing.
  await coach.getByRole("button", { name: en.coach.signIn }).tap();
  await expect(
    page.getByRole("dialog", { name: en.account.panelTitle }),
  ).toBeVisible();
});

/** Loses a Word Strike duel with a wrong answer for each heart, up to game over. */
async function loseWordStrike(page: Page) {
  await page.goto("/play");
  await startWordStrike(page);
  const input = page.getByRole("textbox");
  const go = page.getByRole("button", { name: en.go });

  for (let left = RULES.startHearts - 1; left >= 0; left--) {
    // GO is live once the round is: typing before it is cleared.
    await expect(go).toBeEnabled();
    // A wrong answer in the answer's script: one in another script is not taken.
    await input.fill("가가가");
    await go.click();
    // The next answer waits for this one's heart to break.
    await expect(
      page.getByRole("img", {
        name: t("heartsAria", {
          who: en.you,
          n: left,
          max: RULES.startHearts,
        }),
      }),
    ).toBeVisible();
  }

  await expect(page.getByText(en.toReview)).toBeVisible();
}

test("Stik's strip at game over keeps TO REVIEW in place, and its SIGN IN opens sign-in", async ({
  page,
}) => {
  await loseWordStrike(page);
  const review = page.getByText(en.toReview);
  // Its place in the layout: tapping the button may scroll the board.
  const top = () =>
    review.evaluate((e) =>
      e instanceof HTMLElement ? e.offsetTop : Number.NaN,
    );
  const before = await top();

  // The button takes taps once the tip has typed in; the strip already had
  // the tip's size, so the list under it hasn't moved.
  await page.getByRole("button", { name: en.coach.signIn }).tap();
  await expect(
    page.getByRole("dialog", { name: en.account.panelTitle }),
  ).toBeVisible();
  expect(await top()).toBe(before);
});

test("no screen scrolls sideways", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: en.nav.single })).toBeVisible();
  expect(await scrollsSideways(page)).toBe(false);

  await page.goto("/play");
  await expect(wordStrike(page)).toBeVisible();
  expect(await scrollsSideways(page)).toBe(false);

  await startWordStrike(page);
  expect(await scrollsSideways(page)).toBe(false);
});
