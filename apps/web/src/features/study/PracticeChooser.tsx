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
 * The practice chooser for PRACTISE MISSED WORDS in Stik's hub tip: every way to practise the account's missed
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

  return ways && <PracticeChooserDialog ways={ways} onClose={onClose} />;
}

function PracticeChooserDialog({
  ways,
  onClose,
}: {
  ways: (PracticeWay & { count: number })[];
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
          const name = wayName(way, t);
          const locked = way.count < PRACTICE_MIN_MISSED;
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
              {locked && (
                <span className={w.wayHint}>
                  {t("practice.tooFew", { n: PRACTICE_MIN_MISSED })}
                </span>
              )}
              <span className={w.wayCount}>{way.count}</span>
            </>
          );

          return (
            <li key={way.kind}>
              {!locked ? (
                <Link
                  href="/play"
                  onNavigate={() => startPractice(way.kind)}
                  className={w.way}
                  aria-label={t("practice.wayAria", {
                    way: name,
                    n: way.count,
                  })}
                >
                  {inner}
                </Link>
              ) : (
                <Button
                  className={`${w.way} ${w.wayOff}`}
                  aria-label={t("practice.wayOffAria", {
                    way: name,
                    n: way.count,
                    need: PRACTICE_MIN_MISSED,
                  })}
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
