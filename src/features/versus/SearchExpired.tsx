"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { findOpponent } from "@/features/versus/server/versusSearch";
import type { SearchSettings } from "@/features/versus/useVersusRoom";
import { strings } from "@/i18n/strings";

import { Button, buttonClass } from "../../components/ui/Button";
import { SoundButton } from "../sound/SoundButton";
import { keepSeat } from "./versusSeat";

import styles from "../duel/game.module.css";
import v from "./versus.module.css";

/** An open room nobody joined has expired: "Nobody turned up", SEARCH AGAIN with the same settings, and BACK to the Versus area. */
export function SearchExpired({ search }: { search: SearchSettings }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  const again = () => {
    setFailed(false);
    startTransition(async () => {
      let found: Awaited<ReturnType<typeof findOpponent>>;

      try {
        found = await findOpponent(search);
      } catch {
        found = null;
      }

      if (!found) {
        setFailed(true);

        return;
      }

      keepSeat(found.code, found.token, true);
      router.replace(`/versus/${found.code}`);
    });
  };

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
          disabled={pending}
          aria-busy={pending || undefined}
          onClick={again}
        >
          {pending ? strings.versus.working : strings.versus.searchAgain}
        </Button>
        {failed && (
          <p className={v.messageBody} role="alert">
            {strings.versus.findFailed}
          </p>
        )}
      </div>
    </main>
  );
}
