"use client";

import { PRACTICE_MIN_MISSED } from "@fluency-arcade/core/config/game";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { startPractice } from "@/features/study/practiceLink";
import {
  minigameName,
  type PracticeWay,
  wayName,
} from "@/features/study/practiceWays";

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
  const ways = usePracticeWays(pack, userId);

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
  const t = useTranslations();

  return (
    <Dialog
      title={t("practice.chooserTitle")}
      closeLabel={t("title.close")}
      onClose={onClose}
      className={w.chooser}
    >
      <p className={w.chooserBody}>{t("practice.chooserBody")}</p>
      <ul className={w.ways} aria-label={t("practice.waysLabel")}>
        {ways.map((way) => {
          const aria = t("practice.wayAria", {
            way: wayName(way, t),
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
                  minigameName(way.minigame, t).toUpperCase()
                )}
              </span>
              {way.count < PRACTICE_MIN_MISSED && (
                <span className={w.wayHint}>
                  {t("practice.tooFew", { n: PRACTICE_MIN_MISSED })}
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
