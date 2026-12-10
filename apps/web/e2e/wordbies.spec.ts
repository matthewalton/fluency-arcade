import { WORDBIES } from "@fluency-arcade/core/config/game";
import { en } from "@fluency-arcade/core/i18n/en";
import { expect, type Locator, type Page } from "@playwright/test";

import { answersTo, targetFor } from "./fixtures/answers";
import { fastForwardTo, gameOver, hearts } from "./fixtures/duel";
import { test } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";
import { t } from "./fixtures/text";

/** The hub's SINGLE PLAYER, to the doors page. */
async function toDoors(page: Page) {
  const single = page.getByRole("link", { name: new RegExp(en.nav.single) });

  await page.goto("/");
  await expectHydrated(single);
  await single.click();
  await expect(page).toHaveURL("/single-player");
}

/** The graveyard's Wordbies: walking, just knocked out and just through. */
const scene = (page: Page) =>
  page.getByRole("list", { name: en.wordbies.sceneAria });

/** The Wordbies walking at Stik, in the order they set off. */
const walkers = (page: Page) => scene(page).getByRole("listitem");

/** A walking Wordbie's prompt: its tag's first line, above any letters filled in. */
const promptOf = async (walker: Locator) =>
  (await walker.innerText()).split("\n")[0] ?? "";

/** Text matching any of `texts`. */
const anyOf = (texts: readonly string[]) =>
  new RegExp(
    texts.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"),
  );

/** START from /wordbies, as a guest. */
async function startRun(page: Page) {
  await page.goto("/wordbies");
  const start = page.getByRole("button", { name: en.start });

  await expectHydrated(start);
  await start.click();
}

test("Doors to Wordbies: a knockout, then game over with what got through and what was knocked out", async ({
  page,
}) => {
  await toDoors(page);
  await page.getByRole("link", { name: new RegExp(en.wordbies.name) }).click();
  await expect(page).toHaveURL("/wordbies");

  const start = page.getByRole("button", { name: en.start });

  await expectHydrated(start);
  await start.click();

  // The countdown, then the first Wordbie sets off with its word.
  const first = walkers(page).first();

  await fastForwardTo(page, first);
  const input = page.getByRole("textbox", { name: en.inputLabel });
  const prompt = await promptOf(first);

  await input.fill(targetFor(prompt));
  await input.press("Enter");
  await expect(page.getByRole("img", { name: `${en.score} 1` })).toBeVisible();
  await expect(input).toHaveValue("");

  // A wrong answer locks the input (LOCKED shows for the stun, in CSS); no heart breaks.
  await input.fill("zzz");
  await input.press("Enter");
  await expect(page.getByText(en.wordbies.locked)).toBeAttached();
  await expect(hearts(page, WORDBIES.hearts)).toBeVisible();

  // The rest walk all the way to Stik, a heart each, until none are left.
  await fastForwardTo(page, gameOver(page));
  await expect(gameOver(page)).toContainText(
    t("wordbies.gotThrough", { n: WORDBIES.hearts }),
  );
  await expect(gameOver(page)).toContainText(
    t("wordbies.result", { score: "0001", wave: 1 }),
  );

  // KNOCKED OUT is folded under GOT THROUGH until the player opens it.
  const row = gameOver(page)
    .getByRole("group")
    .getByRole("listitem")
    .filter({ hasText: prompt });

  await expect(row).toBeHidden();
  await gameOver(page)
    .getByText(t("wordbies.knockedOut", { n: 1 }))
    .click();
  await expect(row).toBeVisible();
});

test("MINIGAMES opens the minigames area, whose BACK returns to the doors", async ({
  page,
}) => {
  await toDoors(page);
  await page
    .getByRole("link", { name: new RegExp(en.singlePlayer.minigames) })
    .click();
  await expect(page).toHaveURL("/play");

  const back = page.getByRole("link", { name: en.nav.backAria, exact: true });

  await expectHydrated(back);
  await back.click();
  await expect(page).toHaveURL("/single-player");
});

test("Wordbies: letters fill in from half the walk, a knockout then scores 0, and one that reaches Stik shows its answer", async ({
  page,
}) => {
  await startRun(page);

  // Halfway along its walk, the first Wordbie's tag fills in its answer, a _ for each letter still hidden.
  const first = walkers(page).first();

  await fastForwardTo(page, first);
  const answer = targetFor(await promptOf(first));

  await fastForwardTo(page, first.getByText(/_/));
  await expect(first).not.toContainText(answer);

  // Typed with letters showing: knocked out for +0, the score stays put.
  const input = page.getByRole("textbox", { name: en.inputLabel });

  await input.fill(answer);
  await input.press("Enter");
  await expect(scene(page).getByText("+0")).toBeVisible();
  await expect(page.getByRole("img", { name: `${en.score} 0` })).toBeVisible();
  await expect(hearts(page, WORDBIES.hearts)).toBeVisible();

  // The next one reaches Stik: a heart breaks and its answer shows on its tag, then goes.
  const next = walkers(page).first();
  // Its tag shows the round's answer, which may be any word the meaning accepts (a synonym), not only the first.
  const missed = scene(page).getByText(anyOf(answersTo(await promptOf(next))));

  // Up to the heart breaking, which comes with the miss tag: fast-forwarding a second at a time to the tag itself can step over its 1.5 s.
  await fastForwardTo(page, hearts(page, WORDBIES.hearts - 1));
  await expect(missed).toBeVisible();
  await page.clock.fastForward(WORDBIES.missTagMs);
  await expect(missed).toBeHidden();
});
