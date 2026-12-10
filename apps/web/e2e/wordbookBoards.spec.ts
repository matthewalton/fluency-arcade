import { PRACTICE_MIN_MISSED } from "@fluency-arcade/core/config/game";
import { en } from "@fluency-arcade/core/i18n/en";
import { expect, type Page } from "@playwright/test";

import { right, seedHistory, WORDS, wrong } from "./fixtures/history";
import { expectHydrated } from "./fixtures/hydration";
import { test } from "./fixtures/signedIn";
import { t } from "./fixtures/text";
import { group, openWordbook } from "./fixtures/wordbook";

/**
 * FOCUS TODAY and PROGRESS over the Wordbook's list (#599, #661): a new
 * account's first week, the trouble words, DUE TODAY following the search,
 * PROGRESS's counts jumping to their groups over its weekly charts, and
 * the charts' oldest bar named by its own week.
 */

const focus = (page: Page) =>
  page.getByRole("region", { name: en.wordbook.focus.title });
const progress = (page: Page) =>
  page.getByRole("region", { name: en.wordbook.progress.title });

test("a new account sees its first week and nothing to practise yet", async ({
  page,
}) => {
  await page.goto("/wordbook");

  await expect(progress(page)).toContainText(en.wordbook.progress.firstWeek);
  await expect(
    progress(page).getByText(en.wordbook.progress.firstWeekBody),
  ).toBeVisible();
  await expect(focus(page).getByText(en.wordbook.focus.nothing)).toBeVisible();
  await expect(
    focus(page).getByRole("link", { name: en.wordbook.play }),
  ).toHaveAttribute("href", "/play");
});

test("trouble words list the items the account keeps missing, over all time", async ({
  page,
  signedIn,
}) => {
  const [trouble, fine] = [WORDS[5], WORDS[6]];

  await seedHistory(signedIn.id, [
    { daysAgo: 20, rounds: [right(trouble), right(fine)] },
    ...[3, 2, 1].map((daysAgo) => ({
      daysAgo,
      rounds: [wrong(trouble), right(fine)],
    })),
  ]);
  await openWordbook(page);

  const rows = focus(page)
    .getByRole("group", { name: en.wordbook.focus.troubleTitle })
    .getByRole("listitem");

  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText(trouble.target);
  await expect(rows).toContainText(
    t("wordbook.focus.troubleRight", { right: 1, total: 4 }),
  );
  await expect(rows).toContainText(t("wordbook.focus.troubleMissed", { n: 3 }));
});

test("PROGRESS's counts jump to their groups, over its weekly charts", async ({
  page,
  signedIn,
}) => {
  const solid = WORDS[22];
  const missed = WORDS.slice(1, 4);

  await seedHistory(signedIn.id, [
    ...[60, 55, 40].map((daysAgo) => ({ daysAgo, rounds: [right(solid)] })),
    {
      daysAgo: 1,
      rounds: [right(solid), ...missed.map((w) => wrong(w))],
    },
  ]);
  await openWordbook(page);

  await expect(progress(page)).toContainText(
    t("wordbook.progress.weeks", { n: 6 }),
  );
  await expect(
    progress(page).getByRole("img", {
      name: new RegExp(
        `^Solid items by week, from \\d+ 5 weeks ago to 1 this week$`,
      ),
    }),
  ).toBeVisible();
  // Six bars: the oldest ended five weeks ago.
  await expect(progress(page)).toContainText(
    t("wordbook.progress.weeksAgo", { n: 5 }),
  );
  await expect(
    progress(page).getByRole("link", {
      name: t("wordbook.progress.countAria", { n: 3, label: "due" }),
    }),
  ).toBeVisible();

  const toSolid = progress(page).getByRole("link", {
    name: t("wordbook.progress.countAria", { n: 1, label: "solid" }),
  });

  await expectHydrated(toSolid);
  await toSolid.click();
  await expect(page).toHaveURL(/#group-solid$/);
  await expect(group(page, "solid")).toBeInViewport();
});

test("PROGRESS's two weekly bars read last week and this week", async ({
  page,
  signedIn,
}) => {
  const word = WORDS[22];

  await seedHistory(signedIn.id, [
    { daysAgo: 8, rounds: [right(word)] },
    { daysAgo: 1, rounds: [right(word)] },
  ]);
  await openWordbook(page);

  await expect(progress(page)).toContainText(
    t("wordbook.progress.weeks", { n: 2 }),
  );
  await expect(
    progress(page).getByRole("img", {
      name: /^Solid items by week, from \d+ last week to \d+ this week$/,
    }),
  ).toBeVisible();
  await expect(progress(page)).toContainText(
    t("wordbook.progress.weeksAgo", { n: 1 }),
  );
});

test("DUE TODAY counts the DUE items and PROGRESS the ones due tomorrow, both following the search", async ({
  page,
  signedIn,
}) => {
  // el amor ("love") comes due in about 23 hours: right 7 and 6 days ago.
  // la familia comes due later, el hermano ("brother") and la cabeza are DUE.
  const [tomorrow, later, ...missed] = [30, 31, 34, 35].map((i) => WORDS[i]);

  await seedHistory(signedIn.id, [
    { daysAgo: 7, rounds: [right(tomorrow)] },
    { daysAgo: 6, rounds: [right(tomorrow)] },
    { daysAgo: 2, rounds: [right(later)] },
    { daysAgo: 1, rounds: [right(later), ...missed.map((w) => wrong(w))] },
  ]);
  await openWordbook(page);

  // Too few for a practice duel: the disabled block says why.
  const dueOff = (n: number, tomorrow: number) =>
    focus(page).getByRole("button", {
      name: t("wordbook.focus.dueOffAria", {
        n,
        need: PRACTICE_MIN_MISSED,
        tomorrow,
      }),
    });
  const dueTomorrow = (n: number) =>
    progress(page).getByText(t("wordbook.progress.tomorrow", { n }));

  await expect(dueOff(2, 1)).toBeDisabled();
  await expect(dueOff(2, 1)).toContainText(
    t("wordbook.focus.dueOff", {
      n: 2,
      need: PRACTICE_MIN_MISSED,
      tomorrow: 1,
    }),
  );
  await expect(dueTomorrow(1)).toBeVisible();
  await expect(
    progress(page).getByRole("link", {
      name: t("wordbook.progress.dueTomorrowAria", { n: 2, tomorrow: 1 }),
    }),
  ).toBeVisible();
  // No item has been missed often enough to be a trouble word.
  await expect(
    focus(page).getByText(en.wordbook.focus.noTrouble),
  ).toBeVisible();

  const search = page.getByRole("searchbox", { name: en.wordbook.search });

  await expectHydrated(search);
  await search.fill("love");
  await expect(dueTomorrow(1)).toBeVisible();
  await expect(dueOff(0, 1)).toBeVisible();

  await search.fill("brother");
  await expect(dueOff(1, 0)).toBeVisible();
  await expect(progress(page)).not.toContainText(/TOMORROW/);
  // Trouble words ignore the search.
  await expect(
    focus(page).getByText(en.wordbook.focus.noTrouble),
  ).toBeVisible();
});
