import type { Metadata } from "next";
import { createTranslator } from "next-intl";

import { DIFFICULTIES, VERSUS } from "../config/game.ts";
import { en, type InterfaceText } from "../i18n/en.ts";
import { DEFAULT_INTERFACE_LANG } from "../i18n/interfaceLang.ts";

// Titles, descriptions and share cards are in the static shell, so in the default interface language.
const messages: InterfaceText = en;
const t = createTranslator({ locale: DEFAULT_INTERFACE_LANG, messages });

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
    names.slice(0, -1).join(t("seo.listComma")) +
    t("seo.listAnd") +
    names[names.length - 1]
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
    homeTitle: t("seo.homeTitle", { game, languages }),
    tagline: t("seo.tagline", { languages }),
    cardAlt: t("seo.cardAlt", { game, languages }),
    descriptions: {
      "/": t("seo.homeDescription", { game, languages }),
      "/play": t("seo.playDescription", {
        wordStrike: t("modes.word-strike"),
        gapGuard: t("modes.gap-guard"),
        difficulties: DIFFICULTIES.length,
      }),
      "/versus": t("seo.versusDescription", { n: VERSUS.codeLength }),
      "/study": t("seo.studyDescription"),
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
