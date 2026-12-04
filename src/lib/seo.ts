import type { Metadata } from "next";

import { DIFFICULTIES, VERSUS } from "../config/game.ts";
import { fill } from "../i18n/fill.ts";
import { defaultStrings } from "../i18n/interfaceText.ts";

// Titles, descriptions and share cards are in the static shell, so in the default interface language.
const s = defaultStrings.seo;

/** The fixed pages search engines index, as canonical paths; with the language pages (`learnPaths`), everything else is noindex or blocked. */
export const INDEXED_PATHS = [
  "/",
  "/play",
  "/versus",
  "/study",
  "/privacy",
  "/terms",
  "/credits",
] as const;
export type IndexedPath = (typeof INDEXED_PATHS)[number];

/** "Korean, Spanish and French". */
export function languageList(names: readonly string[]): string {
  if (names.length < 2) {
    return names.join("");
  }

  return (
    names.slice(0, -1).join(s.listComma) + s.listAnd + names[names.length - 1]
  );
}

/**
 * Every SEO text, built from the game's name and the target languages of
 * the packs in the registry (ADR 0001), so a rename or a new pack updates
 * them all.
 */
export function seoCopy(game: string, languageNames: readonly string[]) {
  const languages = languageList(languageNames);

  return {
    game,
    homeTitle: fill(s.homeTitle, { game, languages }),
    tagline: fill(s.tagline, { languages }),
    cardAlt: fill(s.cardAlt, { game, languages }),
    descriptions: {
      "/": fill(s.homeDescription, { game, languages }),
      "/play": fill(s.playDescription, {
        wordStrike: defaultStrings.modes["word-strike"],
        gapGuard: defaultStrings.modes["gap-guard"],
        difficulties: DIFFICULTIES.length,
      }),
      "/versus": fill(s.versusDescription, { n: VERSUS.codeLength }),
      "/study": s.studyDescription,
      "/privacy": fill(s.privacyDescription, { game }),
      "/terms": fill(s.termsDescription, { game }),
      "/credits": fill(s.creditsDescription, { game }),
    } satisfies Record<IndexedPath, string>,
    /** A language's public page (`/learn/korean`), by the target language's English name. */
    learn: (language: string) => ({
      title: fill(s.learnTitle, { language }),
      description: fill(s.learnDescription, {
        game,
        language,
        difficulties: DIFFICULTIES.length,
      }),
    }),
  };
}

export type SeoCopy = ReturnType<typeof seoCopy>;

/** The share card's size (`src/app/opengraph-image.tsx`), which link previews read from the tags. */
export const SHARE_CARD = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  type: "image/png",
} as const;

/**
 * An indexed page's metadata: its title, description and canonical path.
 * An area page gives its area name and the root layout's title template
 * adds the game's name; `/` gives the whole home title. Open Graph and
 * Twitter are given in full, share card included, because a page's object
 * replaces the layout's.
 */
export function indexedMetadata(
  copy: SeoCopy,
  path: IndexedPath,
  title: string,
): Metadata {
  return pageMetadata(
    copy,
    path,
    path === "/" ? { absolute: title } : title,
    copy.descriptions[path],
  );
}

/** A language's public page's metadata (`/learn/korean`), titled like an area page. */
export function learnMetadata(
  copy: SeoCopy,
  language: string,
  path: string,
): Metadata {
  const { title, description } = copy.learn(language);

  return pageMetadata(copy, path, title, description);
}

function pageMetadata(
  copy: SeoCopy,
  path: string,
  title: string | { absolute: string },
  description: string,
): Metadata {
  const { game } = copy;
  const fullTitle =
    typeof title === "string" ? `${title} · ${game}` : title.absolute;
  const images = [{ ...SHARE_CARD, alt: copy.cardAlt }];

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: game,
      title: fullTitle,
      description,
      url: path,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images,
    },
  };
}
