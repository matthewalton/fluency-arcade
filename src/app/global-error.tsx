"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

import { ErrorMessage } from "@/components/ErrorMessage";
import { fill } from "@/fonts/fill";
import { pixel } from "@/fonts/pixel";
import { strings, UI_LANG } from "@/i18n/strings";

import styles from "@/features/duel/game.module.css";

import "./globals.css";

/**
 * An error in the root layout itself, which `error.tsx` can't catch: the same
 * message as the error page, in a document of its own.
 */
export default function GlobalError({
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
    <html lang={UI_LANG} className={`${pixel.variable} ${fill.variable}`}>
      <body>
        <div className={styles.page}>
          <ErrorMessage title={strings.error.title} body={strings.error.body} />
        </div>
      </body>
    </html>
  );
}
