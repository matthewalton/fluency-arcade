import { DIFFICULTIES } from "@fluency-arcade/core/config/game";
import { MINIGAME_PROMPT_KINDS } from "@fluency-arcade/core/game/minigames/shared/ids";
import type { Metadata } from "next";

import type { Translator } from "../i18n/translator.ts";

/** The fixed pages search engines index, as canonical paths; with the language pages (`learnPaths`), everything else is noindex or blocked. */
export const INDEXED_PATHS = [
  "/",
  "/play",
  "/privacy",
  "/terms",
  "/credits",
] as const;
export type IndexedPath = (typeof INDEXED_PATHS)[number];

/** "Korean, Spanish, and French", in the interface language `locale`. */
export const languageList = (names: readonly string[], locale: string) =>
  new Intl.ListFormat(locale, { type: "conjunction" }).format(names);

/**
 * Every SEO text, built from the game's name and the target languages of
 * the packs in the registry (ADR 0001), so a rename or a new pack updates
 * them all. `t` and `locale` are the interface language's: titles,
 * descriptions and share cards are in the static shell, so the default one.
 */
export function seoCopy(
  game: string,
  languageNames: readonly string[],
  { t, locale }: { t: Translator; locale: string },
) {
  const languages = languageList(languageNames, locale);

  return {
    game,
    homeTitle: t("seo.homeTitle", { game, languages }),
    tagline: t("seo.tagline", { languages }),
    cardAlt: t("seo.cardAlt", { game, languages }),
    descriptions: {
      "/": t("seo.homeDescription", { game, languages }),
      "/play": t("seo.playDescription", {
        count: Object.keys(MINIGAME_PROMPT_KINDS).length,
        wordStrike: t("modes.word-strike"),
        gapGuard: t("modes.gap-guard"),
        gauntlet: t("gauntlet.name"),
        difficulties: DIFFICULTIES.length,
      }),
      "/privacy": t("seo.privacyDescription", { game }),
      "/terms": t("seo.termsDescription", { game }),
      "/credits": t("seo.creditsDescription", { game }),
    } satisfies Record<IndexedPath, string>,
    /** A language's public page (`/learn/korean`), by the target language's English name. */
    learn: (language: string) => ({
      title: t("seo.learnTitle", { language }),
      description: t("seo.learnDescription", {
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
