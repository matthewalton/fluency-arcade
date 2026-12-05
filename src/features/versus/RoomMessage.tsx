"use client";

import { useTranslations } from "next-intl";

import { ErrorMessage } from "../../components/ErrorMessage";
import { MenuLink } from "../../components/MenuLink";
import { SoundButton } from "../sound/SoundButton";

import styles from "../duel/game.module.css";
import v from "./versus.module.css";

/**
 * A room that can't be opened, or is still loading. `shell` is the page's
 * static shell: its words hold their place unseen until the interface
 * language is known.
 */
export function RoomMessage({
  title,
  body,
  quiet,
  shell = false,
}: {
  title: string;
  body?: string;
  quiet?: boolean;
  shell?: boolean;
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
    <main className={`${v.wait} ${shell ? v.shellWords : ""}`}>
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
