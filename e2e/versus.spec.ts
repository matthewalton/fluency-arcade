import { expect, type Page } from "@playwright/test";

import { RULES } from "../src/config/game";
import { PACK_COOKIE } from "../src/features/language/packCookie";
import { en } from "../src/i18n/en";
import { answersTo } from "./fixtures/answers";
import { prompt } from "./fixtures/duel";
import { PACK } from "./fixtures/guest";
import { test } from "./fixtures/signedIn";
import { t } from "./fixtures/text";

/** The waiting room's code, read from its letters. */
async function roomCode(page: Page) {
  const code = page.getByRole("img", { name: /^Room code / });
  const name = (await code.getAttribute("aria-label")) ?? "";

  return name
    .replace(t("versus.codeAria", { letters: "" }), "")
    .replaceAll(" ", "");
}

test("a Versus win against a guest goes on the record", async ({
  page,
  browser,
  baseURL,
}) => {
  // Two browsers and a whole match.
  test.slow();
  await page.goto("/versus");
  await page.getByRole("button", { name: en.versus.createButton }).click();

  const code = await roomCode(page);

  // The rival: a guest in a browser of their own.
  const rivalContext = await browser.newContext({ baseURL });

  await rivalContext.addCookies([
    { name: PACK_COOKIE, value: PACK, url: baseURL },
  ]);

  const rival = await rivalContext.newPage();

  await rival.goto("/versus");
  await rival.getByRole("textbox", { name: en.versus.codeLabel }).fill(code);
  await rival.getByRole("button", { name: en.versus.joinButton }).click();

  // The signed-in player answers first every round; the guest never does.
  const input = page.getByRole("textbox", { name: en.inputLabel });
  const go = page.getByRole("button", { name: en.go });
  let asked = "";

  for (let round = 0; round < RULES.startHearts; round++) {
    // The first round comes after the room's countdown and a catch-up poll.
    await expect(go).toBeEnabled({ timeout: 15_000 });
    await expect(prompt(page)).not.toHaveText(asked);
    asked = await prompt(page).innerText();
    await input.fill(answersTo(asked)[0]);
    await go.click();
  }

  // The win reaches the page by the room's next catch-up poll.
  await expect(page.getByText(en.versus.youWin)).toBeVisible({
    timeout: 15_000,
  });
  await rivalContext.close();

  await page.goto("/versus");

  const record = page.getByRole("region", { name: en.versusRecord.title });

  await expect(record).toContainText(t("versusArea.wins", { n: 1 }));
  await expect(record).toContainText(t("versusArea.losses", { n: 0 }));
});
