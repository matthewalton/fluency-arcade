import { z } from "zod";

import { CHOSEN_LICENCES, type FontCredit } from "../../config/credits.ts";
import type { PackMeta } from "../../packs/types.ts";
import libraryCredits from "./libraryCredits.json" with { type: "json" };

/**
 * The Credits page's lists that are worked out rather than written down:
 * what is missing a credit, and the libraries, worked out from `package.json`
 * by `pnpm credits:libraries` and bundled, so the page never reads the file
 * system (a test fails when the list goes stale).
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

/** The hosts of npm's repository shorthands ("github:a/b"); a bare "a/b" is GitHub. */
const SHORTHAND_HOSTS: Record<string, string> = {
  github: "github.com",
  gitlab: "gitlab.com",
  bitbucket: "bitbucket.org",
};

/** A repository field as a web address: "git+https://github.com/a/b.git", "github:a/b" or "a/b" → "https://github.com/a/b". */
function repoUrl(repo: string): string {
  const [, prefix = "github", path] =
    /^(?:(\w+):)?([\w.-]+\/[\w.-]+)$/.exec(repo) ?? [];
  const host = path && SHORTHAND_HOSTS[prefix];

  if (host) {
    return `https://${host}/${path}`;
  }

  return repo.replace(/^git\+/, "").replace(/\.git$/, "");
}

/** Every direct runtime dependency (`dependencies`, not dev tools), by name. */
export const LIBRARY_CREDITS: readonly LibraryCredit[] = libraryCredits;
