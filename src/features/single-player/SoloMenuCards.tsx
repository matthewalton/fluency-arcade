"use client";

import { createContext, use } from "react";

import type { SoloSettings } from "@/features/single-player/soloSettings";
import type { AnyMinigame } from "@/game/types";

import { useMenuScreen } from "../../components/MenuScreen";
import { MinigameCards } from "./MinigameCards";
import { soloCards } from "./soloCards";

/** What the Single player area's cards get from the solo screen around them. */
export interface SoloMenu {
  /** The minigames the pack has content for; all of them until it has loaded. */
  minigames: AnyMinigame[];
  settings: SoloSettings;
  /** The minigame played last this visit, so its card is the active one. */
  lastId: string;
  play: (id: string) => void;
}

/** Given by `SoloScreen` around its menu. */
export const SoloMenuContext = createContext<SoloMenu | null>(null);

/** The Single player area's minigame cards, with their settings and how-to panel. Only inside a `SoloScreen`'s menu. */
export function SoloMenuCards() {
  const { pack, content } = useMenuScreen();
  const menu = use(SoloMenuContext);

  if (!menu) {
    throw new Error("SoloMenuCards needs a SoloScreen");
  }

  const { minigames, settings, lastId, play } = menu;

  return (
    // Keyed by the last minigame too, so a hub tip that opens a card starts the cards there.
    <MinigameCards
      key={`${pack.meta.id}:${lastId}`}
      pack={pack}
      content={content}
      cards={soloCards(minigames)}
      initialId={lastId}
      settings={settings}
      onPlay={play}
    />
  );
}
