/**
 * Writes the Credits page's library list (`src/features/legal/libraryCredits.json`)
 * from `package.json`, so the page bundles it instead of reading
 * `node_modules` at request time (#436). Run it after changing
 * `dependencies`; `pnpm test` fails until you do.
 *
 *   pnpm credits:libraries
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { z } from "zod";

import {
  type LibraryCredit,
  libraryCredit,
} from "../src/features/legal/credits.ts";

const readJson = (file: string): unknown =>
  JSON.parse(readFileSync(file, "utf8"));

/** Every direct runtime library (`dependencies`, not dev tools or our own workspace packages) of the app at `root`, by name. */
export function libraryCredits(root: string): LibraryCredit[] {
  const { dependencies } = z
    .object({ dependencies: z.record(z.string(), z.string()) })
    .parse(readJson(join(root, "package.json")));

  return Object.entries(dependencies)
    .filter(([, version]) => !version.startsWith("workspace:"))
    .map(([name]) => name)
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
