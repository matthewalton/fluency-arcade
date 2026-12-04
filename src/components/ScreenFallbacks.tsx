import { CoachBubble } from "../features/coach/CoachBubble";
import { DailyCardFrame } from "../features/daily/DailyCard";
import { AreaBar, type BarScreen } from "../features/hub/AreaBar";
import { HubCards } from "../features/hub/HubCards";
import { LegalLinks } from "../features/legal/LegalLinks";
import { Brand } from "./Brand";
import { TopBar } from "./TopBar";

import c from "../features/coach/coach.module.css";
import styles from "../features/duel/game.module.css";
import n from "./nav.module.css";

/*
 * What a page shows in its static shell while its Suspense hole reads the
 * chosen pack: the parts of the screen that don't depend on the pack, in the
 * same frames, so the screen fills in without anything moving. Only a
 * refresh, or a page in development, shows them: a client navigation gets
 * the screen prefetched with the pack.
 */

/** `/`'s fallback: the hub with its top bar, Stik waiting, the area cards and the daily card waiting for its line, and the legal links; no account yet. Their words hold their place unseen until the interface language is known. */
export function HubFallback() {
  return (
    <div className={`${styles.page} ${n.menuScale} ${n.shellText}`}>
      <div className={n.screen}>
        <TopBar lead={<Brand place="topBar" shell />} />
        <CoachBubble line={null} className={c.strip} />
        <HubCards daily={<DailyCardFrame />} />
        <LegalLinks shell />
      </div>
    </div>
  );
}

/** The screens outside a pack, always in the default interface language, so their fallback's words show. */
const OUTSIDE_PACK = new Set<BarScreen>(["privacy", "terms", "credits"]);

/** An area screen's fallback: its top bar (BACK, the title strip, the sound button) over its empty frame. */
export function AreaFallback({ screen }: { screen: BarScreen }) {
  return (
    <div
      className={`${styles.page} ${screen === "single" ? n.singleScale : n.menuScale} ${OUTSIDE_PACK.has(screen) ? "" : n.shellText}`}
    >
      <div
        className={`${n.screen} ${screen === "wordbook" ? n.wordbookFrame : ""}`}
      >
        <AreaBar screen={screen} />
      </div>
    </div>
  );
}
