import { AreaBar, type BarScreen } from "./AreaBar";
import { Brand } from "./Brand";
import { CoachBubble } from "./CoachBubble";
import { DailyCardFrame } from "./DailyCard";
import { HubCards } from "./HubCards";
import { LegalLinks } from "./LegalLinks";
import { TopBar } from "./TopBar";

import c from "./coach.module.css";
import styles from "./game.module.css";
import n from "./nav.module.css";

/*
 * What a page shows in its static shell while its Suspense hole reads the
 * chosen pack: the parts of the screen that don't depend on the pack, in the
 * same frames, so the screen fills in without anything moving. Only a
 * refresh, or a page in development, shows them: a client navigation gets
 * the screen prefetched with the pack.
 */

/** `/`'s fallback: the hub with its top bar, Stik waiting, the area cards and the daily card's empty frame, and the legal links; no account yet. */
export function HubFallback() {
  return (
    <div className={`${styles.page} ${n.menuScale}`}>
      <div className={n.screen}>
        <TopBar lead={<Brand place="topBar" />} />
        <CoachBubble line={null} className={c.strip} />
        <HubCards daily={<DailyCardFrame />} />
        <LegalLinks />
      </div>
    </div>
  );
}

/** An area screen's fallback: its top bar (BACK, the title strip, the sound button) over its empty frame. */
export function AreaFallback({ screen }: { screen: BarScreen }) {
  return (
    <div
      className={`${styles.page} ${screen === "single" ? n.singleScale : n.menuScale}`}
    >
      <div
        className={`${n.screen} ${screen === "wordbook" ? n.wordbookFrame : ""}`}
      >
        <AreaBar screen={screen} />
      </div>
    </div>
  );
}
