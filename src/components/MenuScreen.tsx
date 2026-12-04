"use client";

import { type ReactNode, useState } from "react";

import { type Account, useAccount } from "@/features/account/useAccount";
import { usePackContent } from "@/features/language/usePackContent";
import type { LanguagePack, PackShell } from "@/packs/types";

import { SignInDialog } from "../features/account/SignInDialog";
import { useChosenPack } from "../features/language/ChosenPack";
import { PackFonts } from "./PackFonts";
import { packVars } from "./packVars";
import { PortalRoot } from "./ui/PortalRoot";

import styles from "../features/duel/game.module.css";
import n from "./nav.module.css";

/** What a menu screen's top bar and contents get from the screen around them. */
export interface AreaProps {
  pack: PackShell;
  account: Account;
  openSignIn: () => void;
}

/** What a menu screen's contents get: the above, and the pack with its words and gaps once they have loaded. */
export interface MenuProps extends AreaProps {
  content: LanguagePack | null;
}

/** An area that needs the pack's words and gaps: `pack` is the whole pack. */
export type ContentAreaProps = Omit<AreaProps, "pack"> & { pack: LanguagePack };

/**
 * A menu screen that plays no solo duel (the hub, the Versus and Study
 * areas, the Wordbook): loads the chosen pack's content, and puts its
 * top bar over its contents.
 */
export function MenuScreen({
  frameClassName,
  bar,
  children,
}: {
  /** A narrower page frame, such as the Wordbook's. */
  frameClassName?: string;
  bar: (props: AreaProps) => ReactNode;
  children: (props: MenuProps) => ReactNode;
}) {
  const pack = useChosenPack();
  const content = usePackContent(pack.meta.id);
  const account = useAccount();
  const [signInOpen, setSignInOpen] = useState(false);
  const props: AreaProps = {
    pack,
    account,
    openSignIn: () => setSignInOpen(true),
  };

  return (
    <PortalRoot
      className={`${styles.page} ${n.menuScale}`}
      style={packVars(pack)}
    >
      <PackFonts pack={pack} />
      <div className={`${n.screen} ${frameClassName ?? ""}`}>
        {bar(props)}
        {children({ ...props, content })}
      </div>
      {signInOpen && (
        <SignInDialog
          onClose={() => setSignInOpen(false)}
          onSignIn={account.signIn}
        />
      )}
    </PortalRoot>
  );
}
