"use client";

import { useViewportHeight, viewportVars } from "@/lib/useViewportHeight";

import { MenuScreenProvider, useMenuScreen } from "../../components/MenuScreen";
import { PackFonts } from "../../components/PackFonts";
import { packVars } from "../../components/packVars";
import { BotDuel } from "./BotDuel";
import { botSearch, type BotSetup } from "./botGame";

import styles from "../duel/game.module.css";

/** `/versus/bot`: the bot game in the chosen pack, once its words and gaps have loaded. */
export function BotScreen({ setup }: { setup: BotSetup }) {
  return (
    <MenuScreenProvider>
      <BotView setup={setup} />
    </MenuScreenProvider>
  );
}

function BotView({ setup }: { setup: BotSetup }) {
  const { pack, content } = useMenuScreen();
  // The duel fits the visible height, so a phone keyboard doesn't push it off screen.
  const visible = useViewportHeight();

  return (
    <div
      className={styles.page}
      style={{ ...packVars(pack), ...viewportVars(visible) }}
    >
      <PackFonts pack={pack} />
      {content && (
        <BotDuel
          key={`${content.meta.id}?${botSearch(setup)}`}
          pack={content}
          setup={setup}
        />
      )}
    </div>
  );
}
