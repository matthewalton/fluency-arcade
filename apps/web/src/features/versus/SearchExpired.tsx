"use client";

import { getPackShell } from "@fluency-arcade/core/packs/index";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { useRoomActions } from "@/features/versus/useRoomActions";
import type { SearchSettings } from "@/features/versus/useVersusRoom";

import { ChevronIcon } from "../../components/icons/ChevronIcon";
import { Button, buttonClass } from "../../components/ui/Button";
import { SoundButton } from "../sound/SoundButton";

import styles from "../duel/game.module.css";
import v from "./versus.module.css";

/** An open room nobody joined has expired: "Nobody turned up", SEARCH AGAIN with the same settings, and BACK to the Versus area. */
export function SearchExpired({
  search: { packId, ...choice },
}: {
  search: SearchSettings;
}) {
  const t = useTranslations();

  const { busy, error, find } = useRoomActions({
    pack: getPackShell(packId),
    ...choice,
    random: choice.random ?? null,
  });

  return (
    <main className={v.wait}>
      <div className={styles.modeBar}>
        <Link
          href="/versus"
          className={buttonClass(`${styles.modeButton} ${v.menuLink}`)}
          aria-label={t("nav.backAria")}
        >
          <ChevronIcon className={styles.backChevron} />
          {t("nav.back")}
        </Link>
        <span className={styles.duelName}>{t("versus.title")}</span>
        <SoundButton className={styles.modeSound} />
      </div>
      <div className={v.message}>
        <h1 className={v.messageTitle}>{t("versus.nobodyCame")}</h1>
        <p className={v.messageBody}>{t("versus.nobodyCameBody")}</p>
        <Button
          variant="primary"
          className={styles.goldButton}
          disabled={busy != null}
          aria-busy={busy === "find" || undefined}
          onClick={() => void find()}
        >
          {busy === "find" ? t("versus.working") : t("versus.searchAgain")}
        </Button>
        {error && (
          <p className={v.messageBody} role="alert">
            {error}
          </p>
        )}
      </div>
    </main>
  );
}
