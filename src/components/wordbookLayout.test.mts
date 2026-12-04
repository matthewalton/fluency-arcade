import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (file: string) =>
  readFileSync(new URL(file, import.meta.url), "utf8");

const PHONE_AND_TABLET =
  "@media (width < 600px), (600px <= width < 1200px) and (orientation: portrait)";

/** The rules inside every `@media` block with this exact query. */
const inMedia = (css: string, query: string) =>
  css
    .split(query)
    .slice(1)
    .map((after) => {
      let depth = 0;

      for (let i = 0; i < after.length; i++) {
        if (after[i] === "{") {
          depth++;
        } else if (after[i] === "}" && --depth === 0) {
          return after.slice(0, i);
        }
      }

      return after;
    })
    .join("\n");

/** One rule's declarations, by its exact selector. */
const rule = (css: string, selector: string) => {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  return css.match(new RegExp(`(?:^|[}\\s])${escaped}\\s*\\{([^}]*)\\}`))?.[1];
};

// The Wordbook on a phone or tablet held upright (#382): the list keeps most
// of the screen, the pager stays inside the panel, and a short screen scrolls.
// Its real sizes, at 390x844 and 390x664, are checked in the browser.
const wordbook = inMedia(read("./wordbook.module.css"), PHONE_AND_TABLET);
const nav = inMedia(read("./nav.module.css"), PHONE_AND_TABLET);

test("a short phone screen scrolls the page, not past the panel", () => {
  assert.match(
    rule(nav, ".screen.wordbookFrame") ?? "",
    /min-height:\s*calc\(\d+px \* var\(--s\)\)/,
    "the frame has a floor below which the page scrolls",
  );
  assert.match(
    rule(wordbook, ".page") ?? "",
    /min-height:\s*0/,
    "the tab's panel has no floor of its own, so the pager stays inside",
  );
});

test("the Anki export sits in the search and FILTER row", () => {
  assert.match(rule(wordbook, ".export") ?? "", /position:\s*absolute/);
  assert.match(rule(wordbook, ".listHead") ?? "", /padding:\s*0/);
});

test("the Wordbook's coach is the hub's one strip", () => {
  assert.match(
    read("./wordbook/WordbookCoach.tsx"),
    /className=\{`\$\{c\.week\} \$\{c\.strip\}`\}/,
  );
});
