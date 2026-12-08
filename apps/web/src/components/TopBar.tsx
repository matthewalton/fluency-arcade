import type { ReactNode } from "react";

import { SoundButton } from "../features/sound/SoundButton";

import n from "./nav.module.css";

/**
 * The bar on top of the hub and the area screens (board LayoutSet): the brand,
 * or BACK and an area's title strip, on the left, and the corner on the
 * right (round 54, option B): from tablet up the sound button and the
 * account (or SIGN IN) share one frame; on a phone the account's one button
 * opens a menu that holds SOUND.
 */
export function TopBar({
  lead,
  title,
  account,
}: {
  lead: ReactNode;
  /** An area screen's coloured title strip; on a phone it drops under the bar. */
  title?: ReactNode;
  /**
   * The `AccountCorner`. Undefined in a page's fallback, before the account
   * is read: the corner is then held empty, so the sound button and the
   * account appear together and nothing in the bar moves. Null on a page
   * that reads no account (a legal page): the sound button alone, at every
   * width.
   */
  account?: ReactNode;
}) {
  const joined = account !== null;

  return (
    <header className={n.bar}>
      <div className={n.barLead}>{lead}</div>
      {title}
      <div
        className={`${n.barCorner} ${account === undefined ? n.barCornerWaiting : ""}`}
      >
        <div className={`${n.cornerFrame} ${joined ? n.cornerJoined : ""}`}>
          <SoundButton className={n.cornerSound} />
          {joined && <span className={n.cornerDivider} aria-hidden="true" />}
          {account}
        </div>
      </div>
    </header>
  );
}
