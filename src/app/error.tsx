"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

import { ErrorMessage } from "@/components/ErrorMessage";
import { strings } from "@/i18n/strings";

import styles from "@/features/duel/game.module.css";

/**
 * Any page or action that fails, such as CONTINUE or PLAY while offline: laid
 * out like the 404, with Stik dizzy above the message and BACK TO MENU. It
 * sits outside the chosen pack's hole, so it shows no pack's words.
 */
export default function ErrorPage({
  error,
}: {
  error: Error & { digest?: string };
}) {
  useEffect(() => {
    // The player sees the message; the cause goes to Sentry. A server error (it has a digest) was already reported by the server, with its real stack.
    if (!error.digest) {
      Sentry.captureException(error);
    }
  }, [error]);

  return (
    <div className={styles.page}>
      <ErrorMessage title={strings.error.title} body={strings.error.body} />
    </div>
  );
}
