"use client";

import { type ComponentProps, useRef } from "react";

import { useArrowFocus } from "@/lib/useArrowFocus";

/** A `<nav>` whose links and buttons the arrow keys move between (`useArrowFocus`). */
export function ArrowNav(props: ComponentProps<"nav">) {
  const ref = useRef<HTMLElement>(null);

  useArrowFocus(ref);

  return <nav ref={ref} {...props} />;
}
