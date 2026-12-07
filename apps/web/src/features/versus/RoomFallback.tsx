import { getTranslations } from "next-intl/server";

import { RoomMessage } from "./RoomMessage";

import styles from "../duel/game.module.css";

/**
 * A versus room's static shell while its code is read, or an Arena match's
 * (`arena`): the room's bar over CONNECTING, the screen the room shows first.
 */
export async function RoomFallback({ arena = false }: { arena?: boolean }) {
  const t = await getTranslations();

  return (
    <div className={styles.page}>
      <RoomMessage
        name={arena ? t("nav.arena") : undefined}
        title={t("versus.connecting")}
        quiet
      />
    </div>
  );
}
