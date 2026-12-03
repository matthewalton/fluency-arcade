"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { langText } from "@/game/types";
import { fill, strings } from "@/i18n/strings";
import { useLastMissed } from "@/lib/useLastMissed";
import { findItem } from "@/packs";
import type { LanguagePack } from "@/packs/types";
import {
  loadWordbook,
  type Wordbook,
  type WordbookQuery,
} from "@/server/wordbook";

import { AreaScreen } from "./AreaScreen";
import { BookIcon } from "./BookIcon";
import { LangSpan } from "./LangSpan";
import type { ContentAreaProps } from "./MenuScreen";
import { HEART_PATH } from "./pixelHeart";
import { practiceWays } from "./PracticeMissed";
import { PractiseWays } from "./PractiseWays";
import { Button } from "./ui/Button";
import { Panel } from "./ui/Panel";
import { useWordbookHref } from "./wordbook/useWordbookHref";

import ar from "./area.module.css";

const s = strings.studyArea;

/** Missed items the Wordbook panel lists on a desktop. */
const MISSED_SHOWN = 3;

/** The Wordbook panel's page: MISSED, newest miss first. */
const FIRST_MISSED: WordbookQuery = { tab: "missed", order: "newest", page: 1 };

/** `/study`: the Study area. */
export function StudyAreaScreen() {
  return (
    <AreaScreen screen="study">
      {({ content, ...props }) =>
        content && <StudyArea {...props} pack={content} />
      }
    </AreaScreen>
  );
}

/**
 * The Study area (no board of its own: laid out like the Versus area of
 * round 25, contents from NavKitStudy): the Wordbook, with the latest missed
 * items and its counts, and PRACTISE MISSED for each way to practise. A
 * guest sees both dimmed under a SIGN IN banner.
 */
function StudyArea({ pack, account, openSignIn }: ContentAreaProps) {
  const userId = account.user?.id ?? null;
  const guest = !account.pending && !userId;
  const book = useWordbook(pack.meta.id, userId);
  const ways = practiceWays(pack, useLastMissed(pack.meta.id, userId));
  const wordbookHref = useWordbookHref(pack.meta.id);

  return (
    <main className={ar.body}>
      {guest && (
        <Panel className={ar.banner} aria-labelledby="study-sign-in">
          <span className={ar.bannerText}>
            <h2 id="study-sign-in" className={ar.panelTitle}>
              {s.guestTitle}
            </h2>
            <p className={ar.panelBody}>{s.guestBody}</p>
          </span>
          <Button
            variant="primary"
            className={ar.bannerButton}
            onClick={openSignIn}
          >
            {strings.account.signIn}
          </Button>
        </Panel>
      )}

      {/* Unseen until the session is known, so neither a guest's banner nor its absence moves them. */}
      <div
        className={`${ar.studyPanels} ${guest ? ar.locked : ""} ${account.pending ? ar.studyPending : ""}`}
      >
        <section className={ar.dark} aria-labelledby="study-wordbook">
          <div className={ar.darkHead}>
            <BookIcon className={ar.darkIcon} />
            <h2 id="study-wordbook" className={ar.darkTitle}>
              {strings.wordbook.title}
            </h2>
          </div>
          {book && book.missedCount > 0 && (
            <MissedList pack={pack} book={book} />
          )}
          <div className={ar.wordbookFoot}>
            {book && (
              <span className={ar.counts}>
                {fill(s.counts, {
                  missed: book.missedCount,
                  best: book.bestCount,
                })}
              </span>
            )}
            {userId ? (
              <Link href={wordbookHref} className={ar.openWordbook}>
                {s.openWordbook}
              </Link>
            ) : (
              <Button className={ar.openWordbook} disabled>
                {s.openWordbook}
              </Button>
            )}
          </div>
        </section>

        <section className={ar.dark} aria-labelledby="study-practise">
          <div className={ar.darkHead}>
            <svg
              viewBox="0 0 7 6"
              className={ar.darkIcon}
              shapeRendering="crispEdges"
              aria-hidden="true"
            >
              <path fill="var(--player)" d={HEART_PATH} />
            </svg>
            <h2 id="study-practise" className={ar.darkTitle}>
              {s.practiseTitle}
            </h2>
          </div>
          <PractiseWays ways={ways} />
        </section>
      </div>
    </main>
  );
}

function MissedList({ pack, book }: { pack: LanguagePack; book: Wordbook }) {
  const { target, base } = pack.meta;

  return (
    <ul className={ar.missedList} aria-label={s.latestMissed}>
      {book.entries.slice(0, MISSED_SHOWN).map((entry) => {
        const item = findItem(pack, entry.itemId);

        if (!item) {
          return null;
        }

        const baseWord = item.kind === "word" ? item.base[0] : item.base;

        return (
          <li key={entry.itemId} className={ar.missedRow}>
            <LangSpan
              t={langText(target, item.target)}
              className={ar.missedTarget}
            />
            <LangSpan t={langText(base, baseWord)} className={ar.missedBase} />
            <span className={ar.missedCount}>
              {fill(s.missedTimes, { n: entry.misses })}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * The first page of the account's MISSED tab, newest first, and the
 * Wordbook's counts, for the Wordbook panel. Null for a guest, while it
 * loads, and when it didn't load (the panel then shows no list or counts;
 * OPEN WORDBOOK still works).
 */
function useWordbook(packId: string, userId: string | null): Wordbook | null {
  const key = `${userId}\u0000${packId}`;
  const [loaded, setLoaded] = useState<{
    key: string;
    book: Wordbook | null;
  } | null>(null);

  useEffect(() => {
    if (!userId) {
      return;
    }

    let live = true;
    const load = async () => {
      try {
        const book = await loadWordbook(packId, FIRST_MISSED);

        if (live) {
          setLoaded({ key, book });
        }
      } catch {
        // Offline: the panel shows no list or counts, and the Wordbook page retries.
      }
    };

    void load();

    return () => {
      live = false;
    };
  }, [packId, userId, key]);

  return userId && loaded?.key === key ? loaded.book : null;
}
