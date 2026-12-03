"use client";

import { type ReactNode, useState } from "react";

import { getMinigame, MINIGAMES, minigamesFor } from "@/game/minigames";
import type { Minigame } from "@/game/types";
import { singlePlayerCards } from "@/lib/singlePlayerCards";
import { type SoloSettings, useSoloSettings } from "@/lib/soloSettings";
import { type Account, useAccount } from "@/lib/useAccount";
import { usePackContent } from "@/lib/usePackContent";
import { useViewportHeight, viewportHeightVar } from "@/lib/useViewportHeight";
import { useVoices } from "@/lib/useVoices";
import type { LanguagePack, PackShell } from "@/packs/types";
import type { BestRuns } from "@/server/gauntletRuns";

import { useChosenPack } from "./ChosenPack";
import { Duel } from "./Duel";
import { Gauntlet } from "./Gauntlet";
import { PackFonts } from "./PackFonts";
import { packVars } from "./packVars";
import { SignInDialog } from "./SignInDialog";
import { GAUNTLET_ID } from "./soloCards";
import { PortalRoot } from "./ui/PortalRoot";
import { useSoloView } from "./useSoloView";

import styles from "./game.module.css";
import n from "./nav.module.css";

/** What the Single player area gets from the solo screen around it. */
export interface SoloMenuProps {
  pack: PackShell;
  /** The pack with its words and gaps; null until they have loaded. */
  content: LanguagePack | null;
  /** The minigames the pack has content for; all of them until it has loaded. */
  minigames: Minigame[];
  account: Account;
  settings: SoloSettings;
  /** The minigame played last this visit, so its card is the active one. */
  lastId: string;
  play: (id: string) => void;
  openSignIn: () => void;
}

/**
 * The screen that starts solo duels and Gauntlet runs: loads the chosen pack
 * and the session, shows its menu (the Single player area), and swaps it for
 * the duel or run until MENU brings the menu back. The Wordbook's practice links land here too.
 */
export function SoloScreen({
  bestRuns,
  menu,
}: {
  /** The account's best Gauntlet run per mode; null for a guest. */
  bestRuns: BestRuns | null;
  menu: (props: SoloMenuProps) => ReactNode;
}) {
  const shell = useChosenPack();
  const pack = usePackContent(shell.meta.id);
  // Until the pack's content has loaded, every minigame is taken to have
  // content; Listening waits for a voice that speaks the language.
  const voices = useVoices();
  const minigames = singlePlayerCards(
    pack ? minigamesFor(pack) : MINIGAMES,
    voices,
    shell.meta.target.code,
  );
  const settings = useSoloSettings();
  const account = useAccount();
  const [signInOpen, setSignInOpen] = useState(false);
  const openSignIn = () => setSignInOpen(true);
  // The duel fits the visible height, so a phone keyboard doesn't push it off screen.
  const viewportHeight = useViewportHeight();
  const { view, play, toMenu } = useSoloView(pack, settings.direction);
  const { duel } = view;
  const inDuel = duel != null && pack != null;

  return (
    <PortalRoot
      className={inDuel ? styles.page : `${styles.page} ${n.singleScale}`}
      style={{
        ...packVars(shell),
        ...(inDuel ? viewportHeightVar(viewportHeight) : {}),
      }}
    >
      <PackFonts pack={shell} />
      {!inDuel ? (
        menu({
          pack: shell,
          content: pack,
          minigames,
          account,
          settings,
          lastId: view.minigameId,
          play,
          openSignIn,
        })
      ) : view.minigameId === GAUNTLET_ID ? (
        <Gauntlet
          key={duel.run}
          pack={pack}
          games={minigames}
          mode={settings.gauntletMode}
          best={bestRuns?.[settings.gauntletMode] ?? null}
          onMenu={toMenu}
          account={account}
          onOpenSignIn={openSignIn}
        />
      ) : (
        <Duel
          key={duel.run}
          pack={pack}
          minigame={getMinigame(view.minigameId)}
          direction={duel.practice?.direction ?? settings.direction}
          difficulty={settings.difficulty}
          practice={duel.practice != null}
          practiceOnly={duel.practice?.itemIds ?? null}
          onMenu={toMenu}
          account={account}
          onOpenSignIn={openSignIn}
        />
      )}
      {signInOpen && (
        <SignInDialog
          onClose={() => setSignInOpen(false)}
          onSignIn={account.signIn}
        />
      )}
    </PortalRoot>
  );
}
