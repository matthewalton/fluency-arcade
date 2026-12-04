"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useRef } from "react";

import { useStrings } from "@/i18n/StringsProvider";

import { BookIcon } from "../../components/icons/BookIcon";
import { Button } from "../../components/ui/Button";
import { CoachBubble } from "../coach/CoachBubble";
import { ErrorStik } from "../coach/Stik.tsx";

import c from "../coach/coach.module.css";
import w from "./wordbook.module.css";

/** The loading line under Stik's dots: the fallback while the page the URL names streams in. */
export function WordbookLoading() {
  const strings = useStrings();
  const s = strings.wordbook;

  return (
    <>
      {/* Stik's weekly summary loads with the page: its dots until then. */}
      <CoachBubble line={null} className={`${c.week} ${c.strip}`} />
      <div className={w.panel}>
        <p className={w.loading}>{s.loading}</p>
      </div>
    </>
  );
}

/** A book icon, a title and a line in place of the list, with its actions under them. */
export function Message({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className={w.message}>
      <BookIcon className={w.messageIcon} />
      <h2 className={w.messageTitle}>{title}</h2>
      <p className={w.messageText}>{text}</p>
      {children && <div className={w.messageActions}>{children}</div>}
    </div>
  );
}

export function GuestPrompt({ onSignIn }: { onSignIn: () => void }) {
  const strings = useStrings();
  const s = strings.wordbook;

  return (
    <Message title={s.guestTitle} text={s.guestBody}>
      <Button className={w.gold} onClick={onSignIn}>
        {strings.account.signIn}
      </Button>
    </Message>
  );
}

/** No words yet; PLAY unless Stik's welcome above already offers it. */
export function Empty({ play }: { play: boolean }) {
  const strings = useStrings();
  const s = strings.wordbook;

  return (
    <Message title={s.emptyTitle} text={s.emptyBody}>
      {play && (
        <Link href="/play" className={w.gold}>
          {s.play}
        </Link>
      )}
    </Message>
  );
}

/**
 * The load-failed line and RETRY. When it replaces a page whose arrow had
 * focus, that arrow is gone and focus falls to the page; RETRY takes it.
 */
export function LoadFailed({ onRetry }: { onRetry: () => void }) {
  const strings = useStrings();
  const s = strings.wordbook;

  const retryRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (document.activeElement === document.body) {
      retryRef.current?.focus();
    }
  }, []);

  return (
    <div className={w.message} role="alert">
      <ErrorStik />
      <p className={w.messageText}>{s.loadFailed}</p>
      <div className={w.messageActions}>
        <Button ref={retryRef} className={w.plain} onClick={onRetry}>
          {s.retry}
        </Button>
      </div>
    </div>
  );
}
