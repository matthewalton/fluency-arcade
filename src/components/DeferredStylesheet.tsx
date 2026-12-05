"use client";

import { useSyncExternalStore } from "react";

const noSubscribe = () => () => {};

/** A stylesheet added only once the page has hydrated, so it never holds up the first paint; a screen first rendered in the browser adds it at once. */
export function DeferredStylesheet({ href }: { href: string }) {
  const hydrated = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );

  return hydrated && <link rel="stylesheet" href={href} precedence="default" />;
}
