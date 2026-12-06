import type { MetadataRoute } from "next";

import { siteUrl } from "@/config/site";
import { learnPaths } from "@/features/learn/learnPage";
import { INDEXED_PATHS } from "@/lib/seo";

/** The indexed pages on the production host, each language's public page included. No `lastModified`: there is no real date to give. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [...INDEXED_PATHS, ...learnPaths()].map((path) => ({
    url: new URL(path, siteUrl()).href,
  }));
}
