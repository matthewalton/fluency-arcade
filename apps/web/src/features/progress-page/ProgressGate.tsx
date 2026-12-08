"use client";

import type { ReactNode } from "react";

import { useMenuScreen } from "../../components/MenuScreen";
import { GuestPrompt } from "../wordbook/Messages";

import w from "../wordbook/wordbook.module.css";

/** The Progress page is an account's: a guest is asked to sign in, as on the Wordbook. */
export function ProgressGate({ children }: { children: ReactNode }) {
  const { account, openSignIn } = useMenuScreen();

  return account.user ? (
    children
  ) : (
    <div className={w.panel}>
      <GuestPrompt onSignIn={openSignIn} />
    </div>
  );
}
