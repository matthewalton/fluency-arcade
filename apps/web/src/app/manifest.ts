import { GAME_NAME } from "@fluency-arcade/core/config/game";
import type { MetadataRoute } from "next";

import { siteCopy } from "@/config/site";

/** The page's `--screen` colour (globals.css); the manifest can't read CSS variables. */
const SCREEN = "#2a2440";

/** Installs the game with the hi-score bars icon, scaled from its 32px art with nearest neighbour. */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  return {
    name: GAME_NAME,
    short_name: GAME_NAME,
    description: (await siteCopy()).descriptions["/"],
    start_url: "/",
    display: "standalone",
    background_color: SCREEN,
    theme_color: SCREEN,
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
