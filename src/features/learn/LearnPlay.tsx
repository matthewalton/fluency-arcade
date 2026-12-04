"use client";

import { enterHub } from "@/features/language/server/packChoice";
import { useStrings } from "@/i18n/StringsProvider";

import { Button } from "../../components/ui/Button";

import l from "./learn.module.css";

/**
 * The language page's PLAY: chooses its pack, as the language step does
 * (ADR 0011), and opens the hub. A form, so a press before hydration still
 * goes through. The page's only client code.
 */
export function LearnPlay({
  packId,
  size,
}: {
  packId: string;
  size: "hero" | "closing";
}) {
  const strings = useStrings();

  return (
    <form action={enterHub.bind(null, packId)}>
      <Button
        type="submit"
        className={`${l.play} ${size === "hero" ? l.playHero : l.playClosing}`}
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
      </Button>
    </form>
  );
}
