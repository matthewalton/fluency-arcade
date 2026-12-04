import { operatorFrom } from "@/features/legal/operator";
import { seoCopy } from "@/lib/seo";
import { listPacks } from "@/packs";

import { GAME_NAME } from "./game";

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

/** The SEO texts for this build: the game's name and every pack's target language. */
export const siteCopy = () =>
  seoCopy(
    GAME_NAME,
    listPacks().map((p) => p.target.name),
  );

/** Who runs the site and how to reach them, as the Privacy Policy and Terms of Service name them. */
export const OPERATOR = operatorFrom(process.env);
