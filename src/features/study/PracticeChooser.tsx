"use client";

import Link from "next/link";

import { PRACTICE_MIN_MISSED } from "@/config/game";
import { startPractice } from "@/features/study/practiceLink";
import {
  minigameName,
  type PracticeWay,
  wayName,
} from "@/features/study/practiceWays";
import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";
import type { LanguagePack } from "@/packs/types";

import { DirectionLabel } from "../../components/DirectionLabel";
import { Button } from "../../components/ui/Button";
import { Dialog } from "../../components/ui/Dialog";
import { usePracticeWays } from "./usePracticeWays";

import w from "../wordbook/wordbook.module.css";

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
  const ways = usePracticeWays(pack, userId, null);

  return (
    ways && <PracticeChooserDialog ways={ways} only={null} onClose={onClose} />
  );
}

export function PracticeChooserDialog({
  ways,
  only,
  onClose,
}: {
  ways: (PracticeWay & { count: number })[];
  only: readonly string[] | null;
  onClose: () => void;
}) {
  const strings = useStrings();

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
            way: wayName(way, strings),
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
                  minigameName(way.minigame, strings).toUpperCase()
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
