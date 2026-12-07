import { useTranslations } from "next-intl";

import { MenuLink } from "../../components/MenuLink";
import { SoundButton } from "../sound/SoundButton";

import styles from "../duel/game.module.css";
import v from "./versus.module.css";

/** The versus duel's bar, controls only: BACK (gives up the seat), the room code (none in a room FIND OPPONENT paired) and the sound button. Arena's BACK goes to the Multiplayer page (`back`). */
export function VersusModeBar({
  code,
  leave,
  back,
}: {
  code: string | null;
  leave: () => void;
  back?: string;
}) {
  const t = useTranslations();

  return (
    <div className={styles.modeBar}>
      <MenuLink onLeave={leave} href={back} />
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
