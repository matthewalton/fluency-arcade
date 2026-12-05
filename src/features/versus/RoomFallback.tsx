"use client";

import { useTranslations } from "next-intl";

import { RoomMessage } from "./RoomMessage";

import styles from "../duel/game.module.css";

/**
 * A versus room's static shell while its code is read: the room's bar over
 * CONNECTING, the screen the room shows first, its words unseen until the
 * interface language is known.
 */
export function RoomFallback() {
  const t = useTranslations();

  return (
    <div className={styles.page}>
      <RoomMessage title={t("versus.connecting")} quiet shell />
    </div>
  );
}
