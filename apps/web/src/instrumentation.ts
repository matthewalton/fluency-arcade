import * as Sentry from "@sentry/nextjs";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("../sentry.server.config");
  }
}

/** Server render, route handler and server action errors. */
export const onRequestError = Sentry.captureRequestError;
