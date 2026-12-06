"use client";

import { useTranslations } from "next-intl";

import { ErrorMessage } from "../../components/ErrorMessage";
import { MenuLink } from "../../components/MenuLink";
import { SoundButton } from "../sound/SoundButton";

import styles from "../duel/game.module.css";
import v from "./versus.module.css";

/**
 * A room that can't be opened, or is still loading.
 */
export function RoomMessage({
  title,
  body,
  quiet,
}: {
  title: string;
  body?: string;
  quiet?: boolean;
}) {
  const t = useTranslations();

  if (!quiet) {
    return (
      <ErrorMessage
        name={t("versus.title")}
        title={title}
        body={body ?? t("versus.errorBody")}
      />
    );
  }

  return (
    <main className={v.wait}>
      <div className={styles.modeBar}>
        <MenuLink />
        <span className={`${styles.duelName} ${v.roomName}`}>
          {t("versus.title")}
        </span>
        <SoundButton className={styles.modeSound} />
      </div>
      <div className={v.message} role="status">
        <h1 className={v.messageQuiet}>{title}</h1>
      </div>
    </main>
  );
}
