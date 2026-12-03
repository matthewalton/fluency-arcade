"use client";

import type { ReactNode } from "react";

import { AreaScreen } from "../AreaScreen";
import type { ContentAreaProps } from "../MenuScreen";
import { GuestPrompt, WordbookLoading } from "./Messages";
import { BookContext } from "./useBook";

import w from "../wordbook.module.css";

/**
 * `/wordbook`: the Wordbook, under the shared top bar; BACK goes to the Study
 * area. `children` is the page the URL names, a `Book` from the server.
 */
export function WordbookScreen({ children }: { children: ReactNode }) {
  return (
    <AreaScreen screen="wordbook">
      {({ content, ...props }) =>
        content && (
          <WordbookContents {...props} pack={content}>
            {children}
          </WordbookContents>
        )
      }
    </AreaScreen>
  );
}

/**
 * The Wordbook (boards LayoutSetWordbook*): an account's word history one
 * item at a time, in MISSED and BEST tabs over one panel. A guest is asked to
 * sign in. A new account or language pack starts again on MISSED, page 1.
 */
function WordbookContents({
  pack,
  account,
  openSignIn,
  children,
}: ContentAreaProps & { children: ReactNode }) {
  const userId = account.user?.id ?? null;
  let body: ReactNode;

  if (account.pending) {
    body = <WordbookLoading />;
  } else if (!userId) {
    body = (
      <div className={w.panel}>
        <GuestPrompt onSignIn={openSignIn} />
      </div>
    );
  } else {
    body = (
      <BookContext key={`${userId}:${pack.meta.id}`} value={{ pack, userId }}>
        {children}
      </BookContext>
    );
  }

  return <main className={w.body}>{body}</main>;
}
