import { GAME_NAME } from "@fluency-arcade/core/config/game";
import { listPacks } from "@fluency-arcade/core/packs/index";
import { getTranslations } from "next-intl/server";

import { operatorFrom } from "@/features/legal/operator";
import { DEFAULT_INTERFACE_LANG } from "@/i18n/interfaceLang";
import { seoCopy } from "@/lib/seo";

import "server-only";

/**
 * The site's production address, which canonical URLs, the sitemap and
 * robots.txt point at. Vercel sets `VERCEL_PROJECT_PRODUCTION_URL` on every
 * build (a host, no scheme), so a custom domain is picked up without a code
 * change; local builds fall back to the dev server.
 */
export function siteUrl(): URL {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

  return new URL(host ? `https://${host}` : "http://localhost:3000");
}

/** Whether this is the production deployment; previews and local builds must never be indexed. */
export const isProductionSite = () => process.env.VERCEL_ENV === "production";

/** The SEO texts for this build: the game's name and the target language of every pack, in English. */
export const siteCopy = async () =>
  seoCopy(
    GAME_NAME,
    listPacks().map((p) => p.target.name),
    { t: await getTranslations(), locale: DEFAULT_INTERFACE_LANG },
  );

/** Who runs the site and how to reach them, as the Privacy Policy and Terms of Service name them. */
export const OPERATOR = operatorFrom(process.env);
