import { randomUUID } from "node:crypto";

import { EMAIL_ACCOUNT_NAME } from "@fluency-arcade/core/features/account/emailPanel";
import { en } from "@fluency-arcade/core/i18n/en";
import { expect, type Page } from "@playwright/test";

import * as schema from "../src/server/schema";
import { confirmLink, resetLink } from "./fixtures/email";
import { test } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";
import { testDb } from "./fixtures/signedIn";
import { openSignIn } from "./fixtures/signInPanel";
import { escapeRegExp, t } from "./fixtures/text";

const PASSWORD = "first-pass-1";
const NEW_PASSWORD = "second-pass-2";

const text = en.account.email;

/** The sign-in panel, in whichever state it shows. */
const panel = (page: Page) => page.getByRole("dialog");

/**
 * The top bar's account chip, signed in as anyone: it is named after the
 * username, made from the account's name and digits.
 */
const accountChip = (page: Page) =>
  page.getByRole("button", {
    name: new RegExp(
      `^${escapeRegExp(t("account.accountAria", { name: "" }))}`,
    ),
  });

/** Fills the panel's email form (no password field when `password` is null) and presses its main button. */
async function sendForm(
  page: Page,
  button: string,
  email: string | null,
  password: string | null,
) {
  if (email != null) {
    await panel(page).getByLabel(text.email).fill(email);
  }

  if (password != null) {
    await panel(page)
      .getByLabel(text.password, { exact: true })
      .or(panel(page).getByLabel(text.newPassword))
      .fill(password);
  }

  await panel(page).getByRole("button", { name: button, exact: true }).click();
}

async function signOut(page: Page) {
  await expectHydrated(accountChip(page));
  await accountChip(page).click();
  await page.getByRole("menuitem", { name: en.account.signOut }).click();
  await expect(accountChip(page)).toBeHidden();
}

test("a guest makes an account with email and password, confirms it and signs in", async ({
  page,
  isMobile,
}) => {
  const email = `${randomUUID()}@e2e.invalid`;

  await page.goto("/");
  await openSignIn(page, isMobile);
  await panel(page)
    .getByRole("button", { name: text.createAccount, exact: true })
    .click();
  await sendForm(page, text.createAccount, email, PASSWORD);
  await expect(panel(page).getByText(text.notices.checkEmail)).toBeVisible();

  // Not confirmed yet: signing in says so (and sends the link again).
  await panel(page)
    .getByRole("button", { name: text.signIn, exact: true })
    .click();
  await sendForm(page, text.signIn, email, PASSWORD);
  await expect(panel(page).getByText(text.notices.confirmFirst)).toBeVisible();

  // The confirm link signs in and lands on the hub.
  await page.goto(await confirmLink(email));
  await expect(page).toHaveURL("/");
  // The username is made from the generic account name, never the email.
  await expect(accountChip(page)).toHaveAccessibleName(
    new RegExp(
      `^${escapeRegExp(t("account.accountAria", { name: EMAIL_ACCOUNT_NAME }))}\\d+$`,
    ),
  );

  await signOut(page);
  await openSignIn(page, isMobile);
  await sendForm(page, text.signIn, email, "not-the-password");
  await expect(panel(page).getByText(text.notices.wrong)).toBeVisible();

  // The email is kept after a wrong password.
  await sendForm(page, text.signIn, null, PASSWORD);
  await expect(accountChip(page)).toBeVisible();
  await expect(panel(page)).toBeHidden();
});

test("FORGOT PASSWORD? adds a password to an account made with a provider", async ({
  page,
  isMobile,
}) => {
  const id = randomUUID();
  const email = `${id}@e2e.invalid`;
  const name = "Provider Player";

  // An account made with Google: a confirmed email and no password.
  await testDb
    .insert(schema.user)
    .values({ id, name, email, emailVerified: true });

  await page.goto("/");
  await openSignIn(page, isMobile);

  // Making a second account with its email answers like any other sign-up.
  await panel(page)
    .getByRole("button", { name: text.createAccount, exact: true })
    .click();
  await sendForm(page, text.createAccount, email, PASSWORD);
  await expect(panel(page).getByText(text.notices.checkEmail)).toBeVisible();

  await panel(page)
    .getByRole("button", { name: text.signIn, exact: true })
    .click();
  await panel(page)
    .getByRole("button", { name: text.forgot, exact: true })
    .click();
  await sendForm(page, text.sendLink, email, null);
  await expect(panel(page).getByText(text.notices.linkSent)).toBeVisible();

  // The link opens the hub's panel in CHOOSE A NEW PASSWORD.
  await page.goto(await resetLink(email));
  await expect(
    page.getByRole("dialog", { name: text.titles.reset }),
  ).toBeVisible();
  await sendForm(page, text.save, null, NEW_PASSWORD);
  await expect(panel(page).getByText(text.notices.passwordSaved)).toBeVisible();

  await sendForm(page, text.signIn, email, NEW_PASSWORD);
  await expect(accountChip(page)).toBeVisible();

  // The account page lists the new EMAIL method beside the account's email.
  await page.goto("/account");

  const emailRow = page.getByRole("listitem").filter({
    hasText: en.account.emailMethod,
  });

  await expect(emailRow.getByText(email)).toBeVisible();
  await expect(emailRow.getByText(en.account.linked)).toBeVisible();
});
