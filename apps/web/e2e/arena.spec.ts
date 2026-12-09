import { ARENA, FUSE_SEGMENTS, RULES } from "@fluency-arcade/core/config/game";
import { en } from "@fluency-arcade/core/i18n/en";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { expect, type Locator, type Page } from "@playwright/test";

import { answersFor } from "./fixtures/answers";
import { prompt } from "./fixtures/duel";
import { expectHydrated } from "./fixtures/hydration";
import { escapeRegExp, t } from "./fixtures/text";
import { test } from "./fixtures/versus";

/**
 * Arena (#418): two new accounts on different packs (Spanish and Korean)
 * find each other and play their own mixed challenges: Spanish answers right
 * and Korean answers wrong, each looked up in their own pack's data. Over the
 * local realtime stand-in, never Ably (ADR 0022).
 */

// A control can go between finding it and clicking it (the challenge ended,
// or the match did): a click gives up rather than wait out the whole test.
test.use({ actionTimeout: 15_000 });

// FIND OPPONENT pairs any two accounts searching: this file's tests, run at
// once, could pair a player with the other test's rival (#627).
test.describe.configure({ mode: "default" });

/** This player's own hearts in the Arena HUD, showing `n` left. */
const ownHearts = (page: Page, n: number) =>
  page.getByRole("img", {
    name: t("heartsAria", { who: en.you, n, max: RULES.startHearts }),
    exact: true,
  });

/** Game over, as this player sees it. */
const over = (page: Page) =>
  page.getByRole("status").filter({ hasText: en.arena.ratingLabel });

/** The attacks' names, as the bands and the queue bar write them. */
const attackNames = `(${en.arena.attacks.rush}|${en.arena.attacks.spike})`;

/** This player's own hearts and charge, as the HUD names them: every decided challenge changes one. */
const standing = async (page: Page) =>
  (await page.getByRole("main").ariaSnapshot())
    .split("\n")
    .filter(
      (line) =>
        line.includes(`"${en.you}: `) ||
        line.includes(`"${en.arena.yourCharge}: `),
    )
    .join("\n");

/** The Arena door's link on the Multiplayer page, with the rating it shows. */
const arenaDoor = (page: Page) =>
  page.getByRole("link", { name: new RegExp(en.multiplayer.arenaAction) });

/** Opens the Multiplayer page and presses FIND OPPONENT. */
async function findOpponent(page: Page) {
  await page.goto("/multiplayer");
  await expect(page.getByRole("main")).toBeVisible();
  const door = arenaDoor(page);

  await expectHydrated(door);
  await expect(door).toContainText(String(ARENA.startRating));
  await door.click();
  await expect(page).toHaveURL("/arena");
  await expect(page.getByRole("main")).toBeVisible();
}

/** Every option's name, without the key number in front. */
const optionNames = (options: Locator) =>
  options.evaluateAll((buttons) =>
    buttons.map((b) =>
      b.textContent.replace(
        b.querySelector("[aria-hidden='true']")?.textContent ?? "",
        "",
      ),
    ),
  );

/** The word the fake speech last said (a Listening prompt is never written). */
const lastSpoken = (page: Page) =>
  page.evaluate(() =>
    "e2eSpoken" in window && Array.isArray(window.e2eSpoken)
      ? String(window.e2eSpoken.at(-1))
      : "",
  );

type Answers = ReturnType<typeof answersFor>;

/** The challenge's controls, whatever its format. */
function controls(page: Page) {
  const main = page.getByRole("main");
  const tiles = main.getByRole("group", { name: en.sentence.tileRow });
  const input = main.getByRole("textbox", { name: en.inputLabel });
  // Never a sentence's tile or a board's: a challenge that replaces another
  // under the answer must not take a tile for a choice.
  const choices = main
    .getByRole("button")
    .and(
      page.locator(
        `:not([aria-label]):not([aria-label="${en.sentence.tileRow}"] *, [aria-label="${en.matchBoardLabel}"] *)`,
      ),
    )
    .filter({ hasNotText: en.sentence.check })
    .filter({ hasNotText: en.arena.rematch })
    .filter({ hasNotText: en.arena.findAnother });

  const board = main.getByRole("group", { name: en.matchBoardLabel });

  return {
    main,
    input,
    tiles,
    board,
    listening: main.getByRole("group", { name: en.listening.meaningsLabel }),
    check: main.getByRole("button", { name: en.sentence.check }),
    choices,
    /**
     * A control the player can use now: a challenge is live. Word Strike's
     * input stays enabled but read-only between challenges (so a phone
     * keyboard stays open), which is not live.
     */
    live: input
      .or(tiles.getByRole("button"))
      .or(board.getByRole("button"))
      .or(choices)
      .and(page.locator(":enabled:not([aria-disabled='true'], [readonly])"))
      .first(),
  };
}

/** The answers the challenge's written lines take: Gap Guard's sentence and translation, or a word or meaning. */
const acceptedFor = async (page: Page, a: Answers) =>
  (await controls(page).main.getByRole("paragraph").allInnerTexts()).flatMap(
    (p) => [...a.gapAnswers(p), ...a.answersTo(p)],
  );

/**
 * The sentence's tiles in order, from the pack's data. Any tile already on
 * the sentence goes back first: a click that raced the last challenge's end
 * can land on this one's tile of the same word.
 */
async function sentenceFor(page: Page, a: Answers, signal: AbortSignal) {
  const placed = controls(page)
    .main.getByRole("group", { name: en.sentence.answerRow })
    .getByRole("button");

  while ((await placed.count()) > 0) {
    await placed.first().click({ signal });
  }

  return a.sentenceWords(
    await prompt(page).innerText({ signal }),
    await optionNames(controls(page).tiles.getByRole("button")),
  );
}

/** Places the tiles in `words`' order and presses CHECK. */
async function build(
  page: Page,
  words: readonly string[],
  signal: AbortSignal,
) {
  const { tiles, check } = controls(page);

  for (const word of words) {
    // A tile's text is its word, after its key number if it shows one.
    await tiles
      .getByRole("button")
      .filter({ hasText: new RegExp(`(^|\\d)${escapeRegExp(word)}$`) })
      .first()
      .click({ signal });
  }

  await check.click({ signal });
}

/** The board's tiles in one language: each tile carries its own `lang`. */
const boardTiles = (page: Page, lang: string) =>
  controls(page)
    .board.getByRole("button")
    .and(page.locator(`[lang='${lang}']`));

/** The board's tile in one language that reads exactly `text`. */
const boardTile = (page: Page, lang: string, text: string) =>
  boardTiles(page, lang)
    .filter({ hasText: new RegExp(`^${escapeRegExp(text)}$`) })
    .first();

/** Answers the challenge on screen right, whatever its format, from the pack's own data. */
async function answerRight(page: Page, a: Answers, signal: AbortSignal) {
  const { input, tiles, board, listening, choices } = controls(page);

  if (await input.isVisible()) {
    await input.fill(
      a.answersTo(await prompt(page).innerText({ signal }))[0] ?? "",
      { signal },
    );
    await input.press("Enter", { signal });
  } else if (await tiles.isVisible()) {
    await build(page, await sentenceFor(page, a, signal), signal);
  } else if (await board.isVisible()) {
    // Every pair on the board: the third one clears it.
    const words = await boardTiles(page, a.LANGS.target).allInnerTexts();
    const meanings = await boardTiles(page, a.LANGS.base).allInnerTexts();

    for (const word of words) {
      const meaning = a.meaningsOf(word).find((m) => meanings.includes(m));

      if (meaning) {
        await boardTile(page, a.LANGS.target, word).click({ signal });
        await boardTile(page, a.LANGS.base, meaning).click({ signal });
      }
    }
  } else {
    // Listening says its word; the other formats write theirs.
    const accepted = (await listening.isVisible())
      ? a.meaningsOf(await lastSpoken(page))
      : await acceptedFor(page, a);
    const names = await optionNames(choices);

    await choices
      .nth(
        Math.max(
          0,
          names.findIndex((n) => accepted.includes(n)),
        ),
      )
      .click({ signal });
  }
}

/**
 * Answers the challenge on screen wrong, whatever its format: an answer the
 * pack's data says is not right. (This player has no voice, so is never
 * dealt Listening.)
 */
async function answerWrong(page: Page, a: Answers, signal: AbortSignal) {
  const { input, tiles, board, choices } = controls(page);

  if (await input.isVisible()) {
    await input.fill("zzzz", { signal });
    await input.press("Enter", { signal });
  } else if (await tiles.isVisible()) {
    // The sentence back to front (3 words at least, so never the same).
    await build(
      page,
      (await sentenceFor(page, a, signal)).toReversed(),
      signal,
    );
  } else if (await board.isVisible()) {
    const word = (await boardTiles(page, a.LANGS.target).allInnerTexts()).at(0);
    const meanings = await boardTiles(page, a.LANGS.base).allInnerTexts();
    const wrong = meanings.find((m) => !a.meaningsOf(word ?? "").includes(m));

    // The board went (game over) before its tiles were read.
    if (!word || !wrong) {
      return;
    }

    await boardTile(page, a.LANGS.target, word).click({ signal });
    await boardTile(page, a.LANGS.base, wrong).click({ signal });
  } else {
    const accepted = await acceptedFor(page, a);
    const names = await optionNames(choices);

    await choices
      .nth(
        Math.max(
          0,
          names.findIndex((n) => !accepted.includes(n)),
        ),
      )
      .click({ signal });
  }
}

/** An answer helper: its waiting actions take `signal`, so they stop once the challenge is decided. */
type Answer = (page: Page, signal: AbortSignal) => Promise<void>;

/**
 * Answers the live challenge on `page` with `answer` and waits for the
 * server to decide it. Fuses are the server's, in real time (ADR 0026), so
 * no clock is run down here.
 */
async function answerOnce(page: Page, answer: Answer) {
  const { main } = controls(page);
  const asked = await main.innerText();
  const before = await standing(page);
  // The decision stops whatever the answer still waits on: a control of a
  // challenge whose fuse ran out goes dead or is replaced, and a click on it
  // would wait out the whole action timeout while the next challenges run
  // out too (#627).
  const decided = new AbortController();

  await Promise.all([
    (async () => {
      try {
        await answer(page, decided.signal);
      } catch (error) {
        // The challenge ended under the answer (its fuse, or the match): move on.
        if (
          !decided.signal.aborted &&
          !(await over(page).isVisible()) &&
          (await main.innerText()) === asked
        ) {
          throw error;
        }
      }
    })(),
    (async () => {
      // Placed tiles change the page before the server decides, a slow
      // answer skips its band and the incoming queue counts down: wait for
      // the decision itself, which moves this player's hearts or charge.
      await expect
        .poll(
          async () =>
            (await over(page).isVisible()) || (await standing(page)) !== before,
          { timeout: 60_000 },
        )
        .toBe(true);
      decided.abort();
    })(),
  ]);
}

/**
 * Plays `page`'s challenges with `answer` until the match is over, or until
 * `until` says so when a challenge is live, before it is answered.
 */
async function playToEnd(
  page: Page,
  answer: Answer,
  until?: () => Promise<boolean>,
) {
  const { live } = controls(page);

  for (;;) {
    await expect(live.or(over(page)).first()).toBeVisible({ timeout: 60_000 });

    if ((await over(page).isVisible()) || (await until?.())) {
      return;
    }

    await answerOnce(page, answer);
  }
}

test("two players on different packs play a rated Arena match", async ({
  page,
  secondPlayer,
}) => {
  // Two signed-in browsers, up to a minute of matchmaking and a whole
  // match at a slow runner's pace: well past the 90s of test.slow().
  test.setTimeout(240_000);
  const rival = await secondPlayer("ko-en");
  const spanish = answersFor(await loadPack("es-en"));
  const korean = answersFor(await loadPack("ko-en"));

  await findOpponent(page);
  await findOpponent(rival);
  // Matchmaking asks every few seconds, and a slow runner answers each ask
  // in several: pairing can take a while.
  await expect(page).toHaveURL(/\/arena\/[0-9a-f-]{36}$/, { timeout: 60_000 });
  await expect(rival).toHaveURL(page.url(), { timeout: 30_000 });

  // A reload draws the board from the page's own render (#563): with the
  // match's route refused, no browser read can have brought it.
  await expect(controls(page).live).toBeVisible({ timeout: 30_000 });
  await page.route(/\/api\/arena\/[0-9a-f-]{36}/, (route) => route.abort());
  await page.reload();
  await expect(controls(page).live).toBeVisible();
  await page.unroute(/\/api\/arena\/[0-9a-f-]{36}/);

  // Mid-match, BACK tells screen readers that leaving loses the match.
  const leaveLink = page.getByRole("link", { name: en.arena.leaveAria });

  await expect(leaveLink).toBeVisible();

  // A right answer breaks none of the rival's hearts (ADR 0026); each wrong
  // one breaks one of your own. Neither player waits on the other.
  await Promise.all([
    playToEnd(page, (p, signal) => answerRight(p, spanish, signal)),
    playToEnd(rival, (p, signal) => answerWrong(p, korean, signal)),
  ]);
  await expect(ownHearts(rival, 0)).toBeVisible();

  // Equal ratings at K 32: the winner takes 16 from the loser.
  await expect(over(page)).toContainText(en.arena.youWin);
  await expect(over(page)).toContainText(`${ARENA.startRating + 16}+16`);
  await expect(over(rival)).toContainText(en.arena.youLose);
  await expect(over(rival)).toContainText(`${ARENA.startRating - 16}−16`);
  await expect(
    rival.getByRole("button", { name: en.arena.rematch }),
  ).toBeVisible();
  // Once it's over, leaving costs nothing: BACK is plain again.
  await expect(
    page.getByRole("button", { name: en.arena.rematch }),
  ).toBeVisible();
  await expect(leaveLink).toBeHidden();
  await expect(page.getByRole("link", { name: en.menuAria })).toBeVisible();

  // The winner's door shows the new rating.
  await page.goto("/multiplayer");
  await expect(arenaDoor(page)).toContainText(String(ARENA.startRating + 16));
});

test("a right-answer streak sends an attack that waits in the rival's queue, then lands", async ({
  page,
  secondPlayer,
}) => {
  // As above: matchmaking, a 5-second queue and a whole match on a slow runner.
  test.setTimeout(240_000);
  const rival = await secondPlayer("ko-en");
  const spanish = answersFor(await loadPack("es-en"));
  const korean = answersFor(await loadPack("ko-en"));

  await findOpponent(page);
  await findOpponent(rival);
  await expect(page).toHaveURL(/\/arena\/[0-9a-f-]{36}$/, { timeout: 60_000 });
  await expect(rival).toHaveURL(page.url(), { timeout: 30_000 });

  // The rival answers right (so its hearts last), but answers nothing while
  // the player's charge is 2 (their next right answer sends an attack,
  // #515) or an attack waits in its queue, so nothing cancels it. If the
  // player misses instead, the rival plays on. Once an attack has landed it
  // answers wrong to the end. (A slow answer can skip its band, so the
  // player's own SENT band is not waited for.)
  const charged = rival.getByRole("meter", {
    name: new RegExp(
      `${escapeRegExp(en.arena.rivalCharge.replace("{rival}", ""))}: charge 2 of ${ARENA.chargePerAttack}$`,
    ),
  });
  const queued = rival.getByRole("img", {
    name: new RegExp(
      `^${escapeRegExp(en.arena.queueAria.replace("{list}", ""))}${attackNames} in`,
    ),
  });
  const landed = rival
    .getByRole("status")
    .filter({
      hasText: new RegExp(
        Object.values(en.arena.landed).map(escapeRegExp).join("|"),
      ),
    })
    .first();

  /**
   * Half the rival's fuse or less is left. Not later: on a slow runner,
   * seeing it and answering take seconds, and a rival that waits too long
   * times out of all its hearts while the player sits on charge 2.
   */
  const fuseLow = async () =>
    Number(
      (await rival
        .getByRole("meter", { name: en.timeLeftAria, exact: true })
        .getAttribute("aria-valuenow")) ?? FUSE_SEGMENTS,
    ) <=
    FUSE_SEGMENTS / 2;
  const { live } = controls(rival);

  // The band is up for two seconds only, and the rival can be busy all
  // through it: an answer that races its fuse waits out the action timeout
  // on a control that has gone, while the next challenge's band comes and
  // goes (#627). So it is watched for from the start, not looked for between
  // answers.
  const seen = { landed: false };

  void (async () => {
    try {
      await landed.waitFor({ timeout: 0 });
      seen.landed = true;
    } catch {
      // The test ended first: the check below says no attack landed.
    }
  })();

  /**
   * The rival plays right and waits as above until an attack lands on it.
   * While nothing is queued yet, a fuse half gone is answered (right)
   * rather than given up, so a slow player costs the rival no hearts: it
   * gives one up only for an attack already on its way.
   */
  async function untilLanded() {
    for (;;) {
      await playToEnd(
        rival,
        (p, signal) => answerRight(p, korean, signal),
        async () =>
          seen.landed || (await charged.or(queued).first().isVisible()),
      );

      const now: { state: "landed" | "over" | "play" | "save" | "wait" } = {
        state: "wait",
      };

      // Waiting: the attack lands, the player missed and nothing is coming,
      // or the rival's fuse is about to run out with nothing queued yet.
      await expect
        .poll(
          async () => {
            now.state = seen.landed
              ? "landed"
              : (await over(rival).isVisible())
                ? "over"
                : !(await charged.or(queued).first().isVisible())
                  ? "play"
                  : !(await queued.isVisible()) &&
                      (await live.isVisible()) &&
                      (await fuseLow())
                    ? "save"
                    : "wait";

            return now.state;
          },
          // Checked often, so a fuse at half is seen with time left to answer.
          { timeout: 60_000, intervals: [250] },
        )
        .not.toBe("wait");

      if (now.state === "save") {
        await answerOnce(rival, (p, signal) => answerRight(p, korean, signal));
      }

      if (now.state === "play" || now.state === "save") {
        continue;
      }

      // Not a second look at the band: it can be gone by now (#616).
      expect(now.state, "an attack lands before the match ends").toBe("landed");

      return;
    }
  }

  await Promise.all([
    playToEnd(page, (p, signal) => answerRight(p, spanish, signal)),
    (async () => {
      await untilLanded();
      await playToEnd(rival, (p, signal) => answerWrong(p, korean, signal));
    })(),
  ]);

  await expect(over(page)).toContainText(en.arena.youWin);
  await expect(over(rival)).toContainText(en.arena.youLose);
});
