import type { VersusMinigameId } from "@/game/minigames/shared/ids";
import { fill, strings } from "@/i18n/strings";

import { Template } from "../../components/LangSpan";
import { MenuLink } from "../../components/MenuLink";
import { SoundButton } from "../sound/SoundButton";

import styles from "../duel/game.module.css";
import v from "./versus.module.css";

/** The duel's top bar: the menu, VERSUS and the minigame, the room code and the sound switch. */
export function VersusModeBar({
  minigame,
  code,
  leave,
}: {
  minigame: VersusMinigameId;
  code: string;
  leave: () => void;
}) {
  return (
    <div className={styles.modeBar}>
      <MenuLink onLeave={leave} />
      <span className={styles.duelName}>
        {fill(strings.versus.titleMinigame, {
          minigame: (strings.modes[minigame] ?? minigame).toUpperCase(),
        })}
      </span>
      <span className={v.roomTag}>
        <Template
          text={strings.versus.roomCode}
          values={{ code: <span className={v.roomTagCode}>{code}</span> }}
        />
      </span>
      <SoundButton className={`${styles.modeSound} ${v.roomSound}`} />
    </div>
  );
}
