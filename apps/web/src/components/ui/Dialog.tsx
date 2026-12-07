"use client";

import dynamic from "next/dynamic";

/**
 * A modal panel, open while mounted (`DialogPanel` has the details). Its code,
 * Radix's dialog included, is fetched the first time a dialog opens, so pages
 * don't load it up front.
 */
export const Dialog = dynamic(
  async () => (await import("./DialogPanel")).DialogPanel,
);
