"use client";

import Link from "next/link";

import { strings } from "@/i18n/strings";
import { PACK_PARAM } from "@/lib/entry";
import { enterHub } from "@/lib/packChoice";

import l from "./learn.module.css";

/**
 * The language page's PLAY: chooses its pack, as the language step does
 * (ADR 0011), and goes to the hub. The link names the pack too, so `/`
 * chooses it even when PLAY is clicked before hydration or opened in a new
 * tab. The page's only client code.
 */
export function LearnPlay({
  packId,
  size,
}: {
  packId: string;
  size: "hero" | "closing";
}) {
  return (
    <Link
      href={`/?${PACK_PARAM}=${packId}`}
      className={`${l.play} ${size === "hero" ? l.playHero : l.playClosing}`}
      onClick={() => enterHub(packId)}
    >
      <svg
        className={l.playIcon}
        viewBox="0 0 6 7"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <path
          fill="currentColor"
          d="M0 0h2v7h-2zM2 1h2v5h-2zM4 2h1v3h-1zM5 3h1v1h-1z"
        />
      </svg>
      {strings.learn.play}
    </Link>
  );
}
