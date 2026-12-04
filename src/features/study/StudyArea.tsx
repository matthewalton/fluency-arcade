"use client";

import Link from "next/link";

import { practiceWays } from "@/features/study/practiceWays";
import type { StudyData } from "@/features/study/server/data/missed";
import type { Wordbook } from "@/features/wordbook/server/wordbook";
import { langText, targetText } from "@/game/types";
import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";
import { findItem } from "@/packs";
import type { LanguagePack } from "@/packs/types";

import { BookIcon } from "../../components/icons/BookIcon";
import { LangSpan } from "../../components/LangSpan";
import type { ContentAreaProps } from "../../components/MenuScreen";
import { HEART_PATH } from "../../components/pixelHeart";
import { Button } from "../../components/ui/Button";
import { Panel } from "../../components/ui/Panel";
import { AreaScreen } from "../hub/AreaScreen";
import { useWordbookHref } from "../wordbook/useWordbookHref";
import { PractiseWays } from "./PractiseWays";

import ar from "../../components/area.module.css";

/** Missed items the Wordbook panel lists on a desktop. */
const MISSED_SHOWN = 3;

/** `/study`: the Study area. `study`: its panels' account data, read with the page. */
export function StudyAreaScreen({ study }: { study: StudyData }) {
  return (
    <AreaScreen screen="study">
      {({ content, ...props }) =>
        content && <StudyArea {...props} pack={content} study={study} />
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
function StudyArea({
  pack,
  account,
  openSignIn,
  study,
}: ContentAreaProps & { study: StudyData }) {
  const strings = useStrings();
  const s = strings.studyArea;

  const guest = !account.user;
  const book = study?.book ?? null;
  const ways = practiceWays(pack, study?.missed ?? null);
  const wordbookHref = useWordbookHref(pack.meta.id);

  return (
    <main className={ar.body}>
      {guest && <GuestBanner openSignIn={openSignIn} />}

      <div className={`${ar.studyPanels} ${guest ? ar.locked : ""}`}>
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
            {!guest ? (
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

/** A guest's SIGN IN banner over the dimmed area. */
function GuestBanner({ openSignIn }: { openSignIn: () => void }) {
  const strings = useStrings();
  const s = strings.studyArea;

  return (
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
  );
}

function MissedList({ pack, book }: { pack: LanguagePack; book: Wordbook }) {
  const strings = useStrings();
  const s = strings.studyArea;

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
              t={targetText(target, item)}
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
