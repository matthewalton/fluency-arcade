import { useTranslations } from "next-intl";

import { MenuLink } from "../../components/MenuLink";
import { SoundButton } from "../sound/SoundButton";

import styles from "../duel/game.module.css";
import v from "./versus.module.css";

/** The versus duel's bar, controls only: BACK (in a room, gives up the seat), the room code (none in a room FIND OPPONENT paired, nor in a bot game) and the sound button. */
export function VersusModeBar({
  code,
  leave,
}: {
  code: string | null;
  leave?: () => void;
}) {
  const t = useTranslations();

  return (
    <div className={styles.modeBar}>
      <MenuLink onLeave={leave} />
      {/* Kept empty without a code, so the sound button stays at the end. */}
      <span className={v.roomTag}>
        {code &&
          t.rich("versus.roomCode", {
            code,
            room: (chunks) => <span className={v.roomTagCode}>{chunks}</span>,
          })}
      </span>
      <SoundButton className={`${styles.modeSound} ${v.roomSound}`} />
    </div>
  );
}
