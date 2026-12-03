"use client";

import Link from "next/link";
import { useLayoutEffect, useState } from "react";

import { PRACTICE_MIN_MISSED } from "@/config/game";
import { minigamesFor, practiceCount } from "@/game/minigames";
import { promptKindFor } from "@/game/minigames/ids";
import type { Direction, Minigame } from "@/game/types";
import { fill, strings } from "@/i18n/strings";
import { type PracticeKind, startPractice } from "@/lib/practiceLink";
import { type MissedLists, useLastMissed } from "@/lib/useLastMissed";
import { narrowMissed } from "@/lib/wordbookFilter";
import type { LanguageInfo, LanguagePack } from "@/packs/types";

import { DirectionLabel } from "./DirectionLabel";
import { Button } from "./ui/Button";
import { Dialog } from "./ui/Dialog";

import w from "./wordbook.module.css";

/** One way to practise: a directional minigame's prompt kind or another minigame, with how many missed items it would ask. */
export type PracticeWay = {
  kind: PracticeKind;
  minigame: Minigame;
  /** Word Strike's direction, as from and to languages; absent for a minigame without one. */
  languages?: readonly [LanguageInfo, LanguageInfo];
  /** "loading" until the account's missed list for this kind loads; null for a guest, who keeps none. */
  count: number | "loading" | null;
};

/**
 * Every way to practise in this pack, in registry order: Word Strike both
 * ways, Gap Guard when the pack has gap sentences, and Multiple choice. Counts come from the
 * account's missed lists (null for a guest).
 */
export function practiceWays(
  pack: LanguagePack,
  missed: MissedLists | null,
): PracticeWay[] {
  const { base, target } = pack.meta;
  const countOf = (minigame: Minigame, direction: Direction) =>
    missed == null
      ? null
      : (practiceCount(minigame, pack, missed, direction) ?? "loading");

  return minigamesFor(pack).flatMap((minigame): PracticeWay[] => {
    if (!minigame.practiceItems) {
      return [];
    }

    if (!minigame.usesDirection) {
      return [
        { kind: minigame.id, minigame, count: countOf(minigame, "toTarget") },
      ];
    }

    return (
      [
        ["toTarget", base, target],
        ["toBase", target, base],
      ] as const
    ).map(([direction, from, to]) => ({
      kind: promptKindFor(minigame.id, direction),
      minigame,
      languages: [from, to] as const,
      count: countOf(minigame, direction),
    }));
  });
}

export const minigameName = (m: Minigame) => strings.modes[m.id] ?? m.id;

/** A way's name, read out: "English to Korean", or the minigame's name. */
export const wayName = (way: PracticeWay) =>
  way.languages
    ? fill(strings.practice.directionWay, {
        from: way.languages[0].name,
        to: way.languages[1].name,
      })
    : minigameName(way.minigame);

/** Ways with their counts, or null until every count has loaded. */
function useWays(
  pack: LanguagePack,
  userId: string,
  only: readonly string[] | "loading" | null,
): (PracticeWay & { count: number })[] | null {
  const missed = useLastMissed(pack.meta.id, userId);
  const ways = practiceWays(
    pack,
    missed && narrowMissed(missed, only === "loading" ? null : only),
  );

  return ways.every(
    (w): w is PracticeWay & { count: number } => typeof w.count === "number",
  )
    ? ways
    : null;
}

/** The small play arrow before PRACTISE. */
const playArrow = (
  <svg
    className={w.playArrow}
    viewBox="0 0 4 7"
    shapeRendering="crispEdges"
    aria-hidden="true"
  >
    <path
      fill="currentColor"
      d="M0 0h1v7h-1zM1 1h1v5h-1zM2 2h1v3h-1zM3 3h1v1h-1z"
    />
  </svg>
);

/**
 * PRACTISE ▸, a quiet link-like button above the Wordbook's MISSED list
 * (named PRACTISE MISSED WORDS for screen readers): opens a
 * chooser of the ways the account missed words, each with its count. A way
 * with enough missed items opens that duel's ready screen set to practise.
 * Shown only when at least one way has enough. While the Wordbook is
 * filtered, `only` is the filtered MISSED items: counts and the duel's draw use
 * just those, and it stays, disabled, when no way has enough. Null
 * `only` means no filter; "loading" is a filter whose matches haven't arrived,
 * which keeps the button disabled without fetching the missed lists again.
 */
export function PracticeMissed({
  pack,
  userId,
  only,
}: {
  pack: LanguagePack;
  userId: string;
  only: readonly string[] | "loading" | null;
}) {
  const ways = useWays(pack, userId, only);
  const [open, setOpen] = useState(false);

  // The Wordbook is kept (hidden) while its practice duel plays: come back to
  // it with the chooser closed.
  useLayoutEffect(() => () => setOpen(false), []);

  if (!ways) {
    return null;
  }

  if (only === "loading") {
    return (
      <Button
        className={w.practiseLink}
        disabled
        aria-busy
        aria-label={strings.practice.button}
      >
        {playArrow}
        {strings.practice.link}
      </Button>
    );
  }

  if (!ways.some((way) => way.count >= PRACTICE_MIN_MISSED)) {
    return only ? (
      <Button
        className={w.practiseLink}
        disabled
        aria-label={
          only.length === 0
            ? strings.practice.filteredNone
            : fill(strings.practice.filteredTooFew, {
                n: PRACTICE_MIN_MISSED,
              })
        }
      >
        {playArrow}
        {strings.practice.link}
      </Button>
    ) : null;
  }

  return (
    <>
      <Button
        className={w.practiseLink}
        aria-haspopup="dialog"
        aria-label={strings.practice.button}
        onClick={() => setOpen(true)}
      >
        {playArrow}
        {strings.practice.link}
      </Button>
      {open && (
        <Chooser ways={ways} only={only} onClose={() => setOpen(false)} />
      )}
    </>
  );
}

/**
 * The practice chooser on its own, for PRACTISE MISSED WORDS outside the
 * Wordbook (Stik's hub tip): every way to practise the account's missed
 * items, shown once their counts have loaded.
 */
export function PracticeChooser({
  pack,
  userId,
  onClose,
}: {
  pack: LanguagePack;
  userId: string;
  onClose: () => void;
}) {
  const ways = useWays(pack, userId, null);

  return ways && <Chooser ways={ways} only={null} onClose={onClose} />;
}

function Chooser({
  ways,
  only,
  onClose,
}: {
  ways: (PracticeWay & { count: number })[];
  only: readonly string[] | null;
  onClose: () => void;
}) {
  return (
    <Dialog
      title={strings.practice.chooserTitle}
      closeLabel={strings.title.close}
      onClose={onClose}
      className={w.chooser}
    >
      <p className={w.chooserBody}>{strings.practice.chooserBody}</p>
      <ul className={w.ways} aria-label={strings.practice.waysLabel}>
        {ways.map((way) => {
          const aria = fill(strings.practice.wayAria, {
            way: wayName(way),
            n: way.count,
          });
          const inner = (
            <>
              <span className={w.wayName}>
                {way.languages ? (
                  <DirectionLabel
                    from={way.languages[0]}
                    to={way.languages[1]}
                  />
                ) : (
                  minigameName(way.minigame).toUpperCase()
                )}
              </span>
              {way.count < PRACTICE_MIN_MISSED && (
                <span className={w.wayHint}>
                  {fill(strings.practice.tooFew, { n: PRACTICE_MIN_MISSED })}
                </span>
              )}
              <span className={w.wayCount}>{way.count}</span>
            </>
          );

          return (
            <li key={way.kind}>
              {way.count >= PRACTICE_MIN_MISSED ? (
                <Link
                  href="/play"
                  onNavigate={() => startPractice(way.kind, only)}
                  className={w.way}
                  aria-label={aria}
                >
                  {inner}
                </Link>
              ) : (
                <Button
                  className={`${w.way} ${w.wayOff}`}
                  aria-label={aria}
                  disabled
                >
                  {inner}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </Dialog>
  );
}
