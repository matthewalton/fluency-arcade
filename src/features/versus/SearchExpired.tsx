"use client";

import Link from "next/link";

import { useRoomActions } from "@/features/versus/useRoomActions";
import type { SearchSettings } from "@/features/versus/useVersusRoom";
import { useStrings } from "@/i18n/StringsProvider";
import { getPackShell } from "@/packs";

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
  const strings = useStrings();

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
        >
          &lt; {strings.nav.back}
        </Link>
        <span className={styles.duelName}>{strings.versus.title}</span>
        <SoundButton className={styles.modeSound} />
      </div>
      <div className={v.message}>
        <h1 className={v.messageTitle}>{strings.versus.nobodyCame}</h1>
        <p className={v.messageBody}>{strings.versus.nobodyCameBody}</p>
        <Button
          variant="primary"
          className={styles.goldButton}
          disabled={busy != null}
          aria-busy={busy === "find" || undefined}
          onClick={() => void find()}
        >
          {busy === "find"
            ? strings.versus.working
            : strings.versus.searchAgain}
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
