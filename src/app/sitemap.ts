import type { MetadataRoute } from "next";
import { siteUrl } from "@/config/site";
import { INDEXED_PATHS } from "@/lib/seo";

/** The indexed pages on the production host. No `lastModified`: there is no real date to give. */
export default function sitemap(): MetadataRoute.Sitemap {
  return INDEXED_PATHS.map((path) => ({ url: new URL(path, siteUrl()).href }));
}
