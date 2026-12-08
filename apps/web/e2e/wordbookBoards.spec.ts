import { PRACTICE_MIN_MISSED } from "@fluency-arcade/core/config/game";
import { en } from "@fluency-arcade/core/i18n/en";
import { expect, type Page } from "@playwright/test";

import {
  GAP,
  right,
  seedHistory,
  WORDS,
  wrong,
  wrongGap,
} from "./fixtures/history";
import { expectHydrated } from "./fixtures/hydration";
import { test } from "./fixtures/signedIn";
import { t } from "./fixtures/text";
import { group, openWordbook } from "./fixtures/wordbook";

/**
 * FOCUS TODAY and PROGRESS over the Wordbook's list (#599): a new account's
 * first week, the weak spot and its focus items, and PROGRESS's counts
 * jumping to their groups over its weekly charts.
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

test("the weak spot picks its focus items, and PRACTISE waits for enough", async ({
  page,
  signedIn,
}) => {
  const others = WORDS.filter((w) => w.id !== GAP.tests).slice(0, 12);

  await seedHistory(signedIn.id, [
    { daysAgo: 1, rounds: others.map((w) => right(w)) },
    {
      daysAgo: 1,
      minigameId: "gap-guard",
      rounds: Array.from({ length: 10 }, () => wrongGap()),
    },
  ]);
  await openWordbook(page);

  await expect(focus(page)).toContainText(
    t("wordbook.focus.weakLine", {
      kind: en.wordbook.focus.kinds.gap,
      right: 0,
      rest: 100,
    }),
  );
  await expect(focus(page)).toContainText(t("wordbook.focus.count", { n: 1 }));
  await expect(
    focus(page)
      .getByRole("list", { name: en.wordbook.focus.itemsLabel })
      .getByRole("listitem"),
  ).toHaveCount(1);
  await expect(
    focus(page).getByRole("button", {
      name: t("wordbook.focus.practiseTooFew", {
        n: PRACTICE_MIN_MISSED,
        count: 1,
      }),
    }),
  ).toBeDisabled();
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
        `^Solid items by week, from \\d+ 6 weeks ago to 1 this week$`,
      ),
    }),
  ).toBeVisible();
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

test("FOCUS TODAY counts the DUE items and PROGRESS the ones due tomorrow, both following the search", async ({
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

  const due = (n: number) =>
    focus(page).getByText(t("wordbook.focus.due", { n }));
  const dueTomorrow = (n: number) =>
    progress(page).getByText(t("wordbook.progress.tomorrow", { n }));

  await expect(due(2)).toBeVisible();
  await expect(dueTomorrow(1)).toBeVisible();
  await expect(
    progress(page).getByRole("link", {
      name: t("wordbook.progress.dueTomorrowAria", { n: 2, tomorrow: 1 }),
    }),
  ).toBeVisible();

  const search = page.getByRole("searchbox", { name: en.wordbook.search });

  await expectHydrated(search);
  await search.fill("love");
  await expect(dueTomorrow(1)).toBeVisible();
  await expect(focus(page)).not.toContainText(/\d+ DUE/);

  await search.fill("brother");
  await expect(due(1)).toBeVisible();
  await expect(progress(page)).not.toContainText(/TOMORROW/);
});
