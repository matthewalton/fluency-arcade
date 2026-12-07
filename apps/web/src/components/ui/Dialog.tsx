"use client";

import dynamic from "next/dynamic";

/**
 * A modal panel, open while mounted (`DialogPanel` has the details). Its code,
 * Radix's dialog included, is fetched the first time a dialog opens, so pages
 * don't load it up front. `loading` gives it a Suspense boundary of its own:
 * without one, the first open would suspend the page's boundary, hiding the
 * screen behind its skeleton (and running its layout-effect cleanups) while
 * the code arrives.
 */
export const Dialog = dynamic(
  async () => (await import("./DialogPanel")).DialogPanel,
  { loading: () => null },
);
