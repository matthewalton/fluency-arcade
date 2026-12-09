"use client";

import { getPackShell } from "@fluency-arcade/core/packs/index";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { PackFlag } from "../../components/PackFlag";
import { packVars } from "../../components/packVars";
import { Button, buttonClass } from "../../components/ui/Button";
import { searchWindow } from "./arenaRules";
import { useArenaSearch } from "./useArenaSearch";

import styles from "../duel/game.module.css";
import a from "./arena.module.css";

/** Seconds searched as the board shows them, 0:08. */
const clock = (s: number) =>
  `${String(Math.floor(s / 60))}:${String(s % 60).padStart(2, "0")}`;

/** Re-renders every second while searching, for the clock and the widening range. */
function useSecondsSince(since: number | null): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 1000);

    return () => window.clearInterval(tick);
  }, []);

  return since == null ? 0 : Math.max(0, Math.floor((now - since) / 1000));
}

/** The search's last line: what it is doing, TRY AGAIN after a failure, and CANCEL. */
function SearchFoot({ failed, retry }: { failed: boolean; retry: () => void }) {
  const t = useTranslations();

  return (
    <div className={a.searchFoot}>
      <span className={a.searchLine}>
        {failed ? t("arena.findFailed") : t("arena.findingBody")}
      </span>
      {failed && (
        <Button variant="primary" className={styles.goldButton} onClick={retry}>
          {t("arena.tryAgain")}
        </Button>
      )}
      <Link
        href="/multiplayer"
        className={buttonClass(a.secondButton, "outlined")}
      >
        {t("arena.cancel")}
      </Link>
    </div>
  );
}

/**
 * Arena's searching board (board ArASearchDesk, option A): FINDING A RIVAL
 * with the time searched, your card (pack flag, native name, Arena rating),
 * the rival's card with the rating range searched now, and CANCEL. It
 * searches every pack until someone is found or the player cancels.
 */
export function ArenaSearchScreen({ packId }: { packId: string }) {
  const t = useTranslations();
  const { search, failed, retry } = useArenaSearch(packId);
  const seconds = useSecondsSince(search?.since ?? null);
  const pack = getPackShell(packId);
  const { target } = pack.meta;
  const reach = searchWindow(seconds * 1000);

  return (
    <main className={a.searchWrap}>
      <section
        className={a.search}
        role="status"
        aria-labelledby="arena-search"
      >
        <div className={a.searchHead}>
          <h2 id="arena-search" className={a.searchTitle}>
            {t("arena.finding")}
          </h2>
          <span className={a.blink} aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span className={a.searchClock}>{clock(seconds)}</span>
        </div>
        <div className={a.cards}>
          <div className={a.card}>
            <PackFlag pack={pack} className={a.cardFlag} />
            <span className={a.cardYou}>{t("arena.you")}</span>
            <span
              className={a.cardPack}
              lang={target.code}
              dir={target.dir}
              style={packVars(pack)}
            >
              {target.nativeName}
            </span>
            <span className={a.cardRating}>{search?.rating ?? " "}</span>
          </div>
          <span className={a.vs}>{t("arena.vs")}</span>
          <div className={`${a.card} ${a.cardOpen}`}>
            <span
              className={`${a.cardFlag} ${a.cardUnknown}`}
              aria-hidden="true"
            >
              ?
            </span>
            <span className={a.cardRival}>{t("arena.rival")}</span>
            <span className={a.cardPack}>{t("arena.anyLanguage")}</span>
            <span className={a.cardRange}>
              {search
                ? t("arena.range", {
                    low: search.rating - reach,
                    high: search.rating + reach,
                  })
                : " "}
            </span>
          </div>
        </div>
        <SearchFoot failed={failed} retry={retry} />
      </section>
    </main>
  );
}
