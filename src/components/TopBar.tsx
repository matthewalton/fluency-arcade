"use client";

import type { ReactNode } from "react";

import { SoundButton } from "./SoundButton";

import n from "./nav.module.css";

/**
 * The bar on top of the hub and the area screens (board LayoutSet): the brand,
 * or BACK and an area's title strip, on the left, and the sound button and
 * the account (or SIGN IN) on the right.
 */
export function TopBar({
  lead,
  title,
  account,
}: {
  lead: ReactNode;
  /** An area screen's coloured title strip; on a phone it drops under the bar. */
  title?: ReactNode;
  /** The `AccountCorner`; none in a page's fallback, before the pack is read. */
  account?: ReactNode;
}) {
  return (
    <header className={n.bar}>
      <div className={n.barLead}>{lead}</div>
      {title}
      <div className={n.barCorner}>
        <SoundButton className={n.barSound} />
        {account}
      </div>
    </header>
  );
}
