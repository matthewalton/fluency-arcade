import { expect, type Page } from "@playwright/test";

import { RULES } from "../src/config/game";
import { PACK_COOKIE } from "../src/features/language/packCookie";
import { en } from "../src/i18n/en";
import { answersTo } from "./fixtures/answers";
import { prompt } from "./fixtures/duel";
import { PACK } from "./fixtures/guest";
import { test } from "./fixtures/signedIn";
import { escapeRegExp, t } from "./fixtures/text";

/** The waiting room's code, read from its letters. */
async function roomCode(page: Page) {
  const label = t("versus.codeAria", { letters: "" });
  const code = page.getByRole("img", {
    name: new RegExp(`^${escapeRegExp(label)}`),
  });
  const name = (await code.getAttribute("aria-label")) ?? "";

  return name.replace(label, "").replaceAll(" ", "");
}

/** The rival: a guest in a browser of their own, closed when the test ends, pass or fail. */
const versus = test.extend<{ rival: Page }>({
  rival: [
    async ({ browser, baseURL }, use) => {
      const context = await browser.newContext({ baseURL });

      await context.addCookies([
        { name: PACK_COOKIE, value: PACK, url: baseURL },
      ]);
      await use(await context.newPage());
      await context.close();
    },
    { scope: "test" },
  ],
});

versus(
  "a Versus win against a guest goes on the record",
  async ({ page, rival }) => {
    // Two browsers and a whole match.
    versus.slow();
    await page.goto("/versus");
    await page.getByRole("button", { name: en.versus.createButton }).click();

    const code = await roomCode(page);

    await rival.goto("/versus");
    await rival.getByRole("textbox", { name: en.versus.codeLabel }).fill(code);
    await rival.getByRole("button", { name: en.versus.joinButton }).click();

    // The signed-in player answers first every round; the guest never does.
    const input = page.getByRole("textbox", { name: en.inputLabel });
    const go = page.getByRole("button", { name: en.go });
    let asked = "";

    for (let round = 0; round < RULES.startHearts; round++) {
      await expect(go).toBeEnabled();
      await expect(prompt(page)).not.toHaveText(asked);
      asked = await prompt(page).innerText();
      await input.fill(answersTo(asked)[0]);
      await go.click();
    }

    await expect(page.getByText(en.versus.youWin)).toBeVisible();

    await page.goto("/versus");

    const record = page.getByRole("region", { name: en.versusRecord.title });

    await expect(record).toContainText(t("versusArea.wins", { n: 1 }));
    await expect(record).toContainText(t("versusArea.losses", { n: 0 }));
  },
);
