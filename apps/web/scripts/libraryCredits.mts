/**
 * Writes the Credits page's library list (`src/features/legal/libraryCredits.json`)
 * from `package.json`, so the page bundles it instead of reading
 * `node_modules` at request time (#436). Run it after changing
 * `dependencies`; `pnpm test` fails until you do.
 *
 *   pnpm credits:libraries
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";

import { z } from "zod";

import {
  type LibraryCredit,
  libraryCredit,
} from "../src/features/legal/credits.ts";
import { readJson } from "./packJson.mts";

/** Every direct runtime dependency (`dependencies`, not dev tools) of the app at `root`, by name. */
export function libraryCredits(root: string): LibraryCredit[] {
  const { dependencies } = z
    .object({ dependencies: z.record(z.string(), z.string()) })
    .parse(readJson(join(root, "package.json")));

  return Object.keys(dependencies)
    .sort()
    .map((name) =>
      libraryCredit(readJson(join(root, "node_modules", name, "package.json"))),
    );
}

if (process.argv[1] === import.meta.filename) {
  const root = join(import.meta.dirname, "..");

  writeFileSync(
    join(root, "src", "features", "legal", "libraryCredits.json"),
    `${JSON.stringify(libraryCredits(root), null, 2)}\n`,
  );
}
