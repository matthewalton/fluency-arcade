import { DAILY_ITEMS } from "@fluency-arcade/core/config/game";
import { en } from "@fluency-arcade/core/i18n/en";
import { expect, type Page } from "@playwright/test";

import { meaningsOf } from "./fixtures/answers";
import { fastForwardTo, prompt } from "./fixtures/duel";
import { newSession, signIn, test } from "./fixtures/signedIn";
import { t } from "./fixtures/text";

/** The hub's DAILY card once today's is done: the streak and the wait for the next one. */
const doneCard = (page: Page) =>
  page.getByText(
    new RegExp(`^${t("daily.next", { streak: en.daily.streakOne, time: "" })}`),
  );

/** The same line as screen readers hear it, with the time spelled out. */
const doneCardSpoken = (page: Page) =>
  page.getByText(
    new RegExp(
      `^${t("daily.nextAria", { streak: en.daily.streakOne, time: "" })}`.replace(
        /\.$/,
        "",
      ),
    ),
  );

test("the daily, played to the end through misses, is kept for the account", async ({
  page,
  context,
  baseURL,
  signedIn,
}) => {
  // Ten rounds, then three page loads.
  test.slow();
  const input = page.getByRole("textbox", { name: en.inputLabel });
  const go = page.getByRole("button", { name: en.go });
  const asked = (n: number) =>
    page.getByRole("img", {
      name: t("daily.askedAria", { n, total: DAILY_ITEMS }),
    });

  await page.goto("/");
  await page
    .getByRole("link", { name: new RegExp(`^${en.daily.tag}`) })
    .click();
  await page.getByRole("button", { name: en.start }).click();
  await expect(asked(0)).toBeVisible();

  // Two right, a wrong answer, two fuses run out, then the rest right: the
  // run never ends early, however many are missed.
  for (let round = 0; round < DAILY_ITEMS; round++) {
    await expect(go).toBeEnabled();
    await expect(asked(round)).toBeVisible();

    if (round === 3 || round === 4) {
      await fastForwardTo(page, asked(round + 1));
      continue;
    }

    const shown = await prompt(page).innerText();

    await input.fill(round === 2 ? "not it" : meaningsOf(shown)[0]);
    await go.click();
    await expect(asked(round + 1)).toBeVisible();
  }

  const done = page.getByRole("status").filter({ hasText: en.daily.done });

  await expect(done).toBeVisible();
  await expect(page.getByText(en.gameOver)).toHaveCount(0);
  // DAILY DONE drops the answer strip (round 46, option B).
  await expect(input).toHaveCount(0);
  await expect(go).toHaveCount(0);
  await expect(
    done.getByRole("img", {
      name: t("daily.rightAria", { n: DAILY_ITEMS - 3, total: DAILY_ITEMS }),
    }),
  ).toBeVisible();
  await expect(done).toContainText(t("daily.day", { n: 1 }));
  await expect(done.getByRole("listitem")).toHaveCount(3);
  // Its BACK is named for where it goes, not "< BACK", and has focus.
  await expect(done.getByRole("button", { name: en.menuAria })).toBeFocused();

  // Reopening it goes back to the hub, where the card shows it done.
  await page.goto("/daily");
  await expect(page).toHaveURL("/");
  await expect(doneCard(page)).toBeVisible();
  // Screen readers skip the short line and hear it spelled out instead.
  await expect(doneCard(page)).toHaveAttribute("aria-hidden", "true");
  await expect(doneCardSpoken(page)).toBeAttached();

  // Another session of the same player sees it done too.
  await context.clearCookies({ name: /better-auth/ });
  await signIn(context, baseURL ?? "", await newSession(signedIn.id));
  await page.reload();
  await expect(doneCard(page)).toBeVisible();
});
