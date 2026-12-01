"use client";

import { useState, type ReactNode } from "react";
import { useAccount, type Account } from "@/lib/useAccount";
import { useChosenPack } from "@/lib/packChoice";
import type { LanguagePack } from "@/packs/types";
import { AreaBar, type BarScreen } from "./AreaBar";
import styles from "./game.module.css";
import n from "./nav.module.css";
import { PackFonts, packVars } from "./PackFonts";
import { SignInDialog } from "./SignInDialog";
import { PortalRoot } from "./ui/PortalRoot";

/** What an area's contents get from the screen around them. */
export interface AreaProps {
  pack: LanguagePack;
  account: Account;
  openSignIn: () => void;
}

/**
 * A screen under the shared top bar that plays no solo duel (the Versus and
 * Study areas, the Wordbook): loads the chosen pack and the session, and puts
 * the top bar over its contents. The Wordbook's frame is narrower on a desktop.
 */
export function AreaScreen({ screen, children }: { screen: BarScreen; children: (props: AreaProps) => ReactNode }) {
  const pack = useChosenPack();
  const account = useAccount(pack.meta.id);
  const [signInOpen, setSignInOpen] = useState(false);
  const openSignIn = () => setSignInOpen(true);

  return (
    <PortalRoot className={`${styles.page} ${n.menuScale}`} style={packVars(pack)}>
      <PackFonts pack={pack} />
      <div className={`${n.screen} ${screen === "wordbook" ? n.wordbookFrame : ""}`}>
        <AreaBar screen={screen} pack={pack} account={account} onOpenSignIn={openSignIn} />
        {children({ pack, account, openSignIn })}
      </div>
      {signInOpen && <SignInDialog onClose={() => setSignInOpen(false)} onSignIn={account.signIn} />}
    </PortalRoot>
  );
}
