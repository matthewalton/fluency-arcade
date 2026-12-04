import { useStrings } from "@/i18n/StringsProvider";

import { Template } from "../../components/LangSpan";
import { MenuLink } from "../../components/MenuLink";
import { SoundButton } from "../sound/SoundButton";

import styles from "../duel/game.module.css";
import v from "./versus.module.css";

/** The versus duel's bar, controls only: BACK (gives up the seat), the room code (none in a room FIND OPPONENT paired) and the sound button. */
export function VersusModeBar({
  code,
  leave,
}: {
  code: string | null;
  leave: () => void;
}) {
  const strings = useStrings();

  return (
    <div className={styles.modeBar}>
      <MenuLink label={strings.nav.back} onLeave={leave} />
      {/* Kept empty without a code, so the sound button stays at the end. */}
      <span className={v.roomTag}>
        {code && (
          <Template
            text={strings.versus.roomCode}
            values={{ code: <span className={v.roomTagCode}>{code}</span> }}
          />
        )}
      </span>
      <SoundButton className={`${styles.modeSound} ${v.roomSound}`} />
    </div>
  );
}
