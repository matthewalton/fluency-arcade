"use client";

import { loadPack } from "@fluency-arcade/core/packs/index";
import { type ReactNode, use } from "react";

import { useMenuScreen } from "../../components/MenuScreen";
import { GuestPrompt } from "./Messages";
import { BookContext } from "./useBook";

import w from "./wordbook.module.css";

/**
 * The Wordbook (boards LayoutSetWordbook*): an account's word history one
 * item at a time, in MISSED and BEST tabs over one panel. For an account it
 * suspends until the pack's words have loaded (`WordbookScreen` shows the
 * skeleton meanwhile); a guest is asked to sign in at once.
 */
export function WordbookContents({ children }: { children: ReactNode }) {
  const { pack: shell, account, openSignIn } = useMenuScreen();
  const userId = account.user?.id ?? null;

  if (!userId) {
    return (
      <div className={w.panel}>
        <GuestPrompt onSignIn={openSignIn} />
      </div>
    );
  }

  // One promise per pack (`loadPack` shares it), so `use` waits once.
  const pack = use(loadPack(shell.meta.id));

  return (
    <BookContext key={`${userId}:${pack.meta.id}`} value={{ pack, userId }}>
      {children}
    </BookContext>
  );
}
