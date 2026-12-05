"use client";

import type { ReactNode } from "react";

import { useMenuScreen } from "../../components/MenuScreen";
import { GuestPrompt } from "./Messages";
import { BookContext } from "./useBook";

import w from "./wordbook.module.css";

/**
 * The Wordbook (boards LayoutSetWordbook*): an account's word history one
 * item at a time, in MISSED and BEST tabs over one panel, once the pack's
 * words have loaded; `skeleton` until then. A guest is asked to sign in.
 */
export function WordbookContents({
  skeleton,
  children,
}: {
  skeleton: ReactNode;
  children: ReactNode;
}) {
  const { content: pack, account, openSignIn } = useMenuScreen();
  const userId = account.user?.id ?? null;

  let body: ReactNode;

  if (!userId) {
    body = (
      <div className={w.panel}>
        <GuestPrompt onSignIn={openSignIn} />
      </div>
    );
  } else if (!pack) {
    body = skeleton;
  } else {
    body = (
      <BookContext key={`${userId}:${pack.meta.id}`} value={{ pack, userId }}>
        {children}
      </BookContext>
    );
  }

  return <main className={w.body}>{body}</main>;
}
