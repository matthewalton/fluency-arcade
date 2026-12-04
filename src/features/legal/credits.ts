import { readFileSync } from "node:fs";
import { join } from "node:path";

import { z } from "zod";

import { CHOSEN_LICENCES, type FontCredit } from "../../config/credits.ts";
import type { PackMeta } from "../../packs/types.ts";

/**
 * The Credits page's lists that are worked out rather than written down:
 * what is missing a credit, and the libraries, read from `package.json` at
 * build time so the list never goes stale.
 */

/** What lacks a credit, one line each: a pack without `credits`, or a pack font with no font credit. */
export function missingCredits(
  packs: readonly PackMeta[],
  fonts: readonly FontCredit[],
): string[] {
  const credited = new Set(fonts.map((f) => f.family));

  return packs.flatMap((p) => [
    ...(p.credits?.length ? [] : [`${p.id} has no credits`]),
    ...(credited.has(p.fonts.words.family)
      ? []
      : [`${p.id} loads ${p.fonts.words.family}, which has no font credit`]),
  ]);
}

export interface LibraryCredit {
  /** The package name, e.g. "next". */
  name: string;
  licence: string;
  /** Its homepage, else its repository; null when it gives neither. */
  url: string | null;
}

const manifestSchema = z.looseObject({
  name: z.string(),
  license: z.string(),
  homepage: z.string().nullish(),
  repository: z
    .union([z.string(), z.looseObject({ url: z.string() })])
    .nullish(),
});

/** A library's credit from its own `package.json`. */
export function libraryCredit(manifest: unknown): LibraryCredit {
  const { name, license, homepage, repository } =
    manifestSchema.parse(manifest);
  const repo = typeof repository === "string" ? repository : repository?.url;

  return {
    name,
    licence: CHOSEN_LICENCES[name] ?? license,
    url: homepage || (repo ? repoUrl(repo) : null),
  };
}

/** A repository field as a web address: "git+https://github.com/a/b.git" or "a/b" → "https://github.com/a/b". */
function repoUrl(repo: string): string {
  if (/^[\w.-]+\/[\w.-]+$/.test(repo)) {
    return `https://github.com/${repo}`;
  }

  return repo.replace(/^git\+/, "").replace(/\.git$/, "");
}

const readJson = (path: string): unknown =>
  JSON.parse(readFileSync(path, "utf8"));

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
