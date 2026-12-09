import { randomUUID } from "node:crypto";

import {
  type ProviderId,
  PROVIDERS,
} from "@fluency-arcade/core/features/account/providers";
import { utcDay } from "@fluency-arcade/core/features/daily/daily";
import { en } from "@fluency-arcade/core/i18n/en";
import { expect, type Page } from "@playwright/test";
import { eq } from "drizzle-orm";

import * as schema from "../src/server/schema";
import { PACK } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";
import { PLAYER_NAME, signIn, test, testDb } from "./fixtures/signedIn";
import { t } from "./fixtures/text";

/** The top bar's account chip, which opens the account menu. */
const accountChip = (page: Page) =>
  page.getByRole("button", {
    name: t("account.accountAria", { name: PLAYER_NAME }),
  });

/** A guest's top bar corner: SIGN IN, or on a phone the one button whose menu holds SIGN IN. */
const signInButton = (page: Page) =>
  page
    .getByRole("button", { name: en.account.signInAria, exact: true })
    .or(page.getByRole("button", { name: en.account.guestMenuAria }));

/**
 * Opens sign-in from the top bar; on a phone, through the corner's menu,
 * whose button opens nothing until the page has hydrated.
 */
async function openSignIn(page: Page, isMobile: boolean) {
  await expectHydrated(signInButton(page));
  await signInButton(page).click();

  if (isMobile) {
    await page.getByRole("menuitem", { name: en.account.signIn }).click();
  }
}

async function openAccountMenu(page: Page) {
  await expectHydrated(accountChip(page));
  await accountChip(page).click();

  return page.getByRole("menu");
}

test("signing out returns to the guest view, with the providers to sign in again", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  await expect(signInButton(page)).toBeHidden();

  const menu = await openAccountMenu(page);

  await expect(menu.getByText(PLAYER_NAME.toUpperCase())).toBeVisible();
  await menu.getByRole("menuitem", { name: en.account.signOut }).click();
  await expect(signInButton(page)).toBeVisible();
  await expect(accountChip(page)).toBeHidden();

  // Still a guest after a reload: the session is gone, not just hidden.
  await page.reload();
  await expect(accountChip(page)).toBeHidden();

  // The account page is for accounts: a guest lands on the hub.
  await page.goto("/account");
  await expect(page).toHaveURL("/");
  await openSignIn(page, isMobile);

  // The providers are listed, never clicked: no test reaches a real provider.
  const dialog = page.getByRole("dialog", { name: en.account.panelTitle });
  const providerButton = (provider: ProviderId) =>
    dialog.getByRole("button", {
      name: t("account.continueWith", {
        provider: en.account.providers[provider],
      }),
    });

  for (const provider of PROVIDERS.filter((id) => id !== "apple")) {
    await expect(providerButton(provider)).toBeVisible();
  }

  // The tests run without Apple's keys, so no Apple button that would fail.
  await expect(providerButton("apple")).toBeHidden();
});

test("deleting the account removes it", async ({
  page,
  context,
  baseURL,
  signedIn,
}) => {
  await page.goto("/account");

  const deleteButton = page.getByRole("button", {
    name: en.account.delete.button,
  });

  await expectHydrated(deleteButton);
  await deleteButton.click();
  await page
    .getByRole("dialog", { name: en.account.delete.title })
    .getByRole("button", { name: en.account.delete.confirm })
    .click();
  await expect(signInButton(page)).toBeVisible();
  await expect
    .poll(() => testDb.$count(schema.user, eq(schema.user.id, signedIn.id)))
    .toBe(0);

  // The deleted session's cookie no longer signs anyone in.
  await signIn(context, baseURL ?? "", signedIn.token);
  await page.reload();
  await expect(signInButton(page)).toBeVisible();
});

test("the account menu's shortcuts lead to the account page, where the username changes", async ({
  page,
}) => {
  await page.goto("/");

  const menu = await openAccountMenu(page);

  for (const name of [
    en.nav.leaderboard,
    en.wordbook.title,
    en.daily.tag,
    en.account.menu.language,
  ]) {
    await expect(menu.getByRole("menuitem", { name })).toBeVisible();
  }

  await menu.getByRole("menuitem", { name: en.account.menu.account }).click();
  await expect(page).toHaveURL("/account");
  await expect(
    page.getByRole("heading", { name: en.account.page.title }),
  ).toBeVisible();

  const username = `E2E${String(Date.now() % 1_000_000)}`;

  await page
    .getByRole("button", { name: en.account.username.changeAria })
    .click();

  const dialog = page.getByRole("dialog", { name: en.account.username.title });

  await dialog
    .getByRole("textbox", { name: en.account.username.label })
    .fill(username);
  await dialog.getByRole("button", { name: en.account.username.save }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText(username, { exact: true })).toBeVisible();
});

test("the account menu's DAILY is marked done once today's daily is done", async ({
  page,
  signedIn,
}) => {
  await testDb.insert(schema.dailyStreak).values({
    userId: signedIn.id,
    packId: PACK,
    lastDay: utcDay(new Date()),
    current: 1,
    best: 1,
  });
  await page.goto("/");

  const menu = await openAccountMenu(page);

  await expect(
    menu.getByRole("menuitem", { name: en.account.menu.dailyDoneAria }),
  ).toHaveAttribute("aria-disabled", "true");
  await expect(
    menu.getByRole("menuitem", { name: en.daily.tag, exact: true }),
  ).toBeHidden();
});

test("a sign-in method unlinks, and the last one can't be", async ({
  page,
  signedIn,
}) => {
  await testDb.insert(schema.account).values(
    (["google", "github"] as const).map((providerId) => ({
      id: randomUUID(),
      accountId: randomUUID(),
      providerId,
      userId: signedIn.id,
    })),
  );
  await page.goto("/account");

  const unlink = (provider: "google" | "github") =>
    page.getByRole("button", {
      name: t("account.unlinkAria", {
        provider: en.account.providers[provider],
      }),
    });

  await expect(unlink("google")).toBeVisible();
  // Apple isn't set up in the tests, so it isn't offered as a method.
  await expect(
    page.getByRole("button", {
      name: t("account.linkAria", { provider: en.account.providers.apple }),
    }),
  ).toBeHidden();
  await unlink("github").click();
  await expect(
    page.getByRole("button", {
      name: t("account.linkAria", { provider: en.account.providers.github }),
    }),
  ).toBeVisible();
  // Google is the last method left: no UNLINK, so the account keeps a way in.
  await expect(unlink("google")).toBeHidden();
  await expect
    .poll(() =>
      testDb.$count(schema.account, eq(schema.account.userId, signedIn.id)),
    )
    .toBe(1);
});
