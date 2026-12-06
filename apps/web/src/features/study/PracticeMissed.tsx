"use client";

import { PRACTICE_MIN_MISSED } from "@fluency-arcade/core/config/game";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import { useLayoutEffect, useState } from "react";

import type { MissedLists } from "@/features/study/missedLists";

import { Button } from "../../components/ui/Button";
import { PracticeChooserDialog } from "./PracticeChooser";
import { countedWays } from "./usePracticeWays";

/**
 * PRACTISE MISSED WORDS in Stik's weekly summary on the Wordbook: opens a
 * chooser of the ways the account missed words, each with its count. A way
 * with enough missed items opens that duel's ready screen set to practise.
 * Shown only when at least one way has enough. While the Wordbook's MISSED
 * tab is filtered, `only` is its matches: counts and the duel's draw use just
 * those, and the button stays, disabled, when no way has enough. Null `only`
 * means no filter; "loading" is a filter whose matches haven't arrived, which
 * keeps the button disabled. The missed lists are read with the page, so
 * whether the button shows is known in the first render and nothing under it
 * moves; null `missed` (a failed read) shows none.
 */
export function PracticeMissed({
  pack,
  missed,
  only,
}: {
  pack: LanguagePack;
  missed: MissedLists | null;
  only: readonly string[] | "loading" | null;
}) {
  const t = useTranslations();

  const ways =
    missed && countedWays(pack, missed, only === "loading" ? null : only);
  const [open, setOpen] = useState(false);

  // The Wordbook is kept (hidden) while its practice duel plays: come back to
  // it with the chooser closed.
  useLayoutEffect(() => () => setOpen(false), []);

  if (!ways) {
    return null;
  }

  // Disabled until the filter's matches arrive.
  if (only === "loading") {
    return (
      <Button variant="primary" disabled aria-busy>
        {t("practice.button")}
      </Button>
    );
  }

  if (!ways.some((way) => way.count >= PRACTICE_MIN_MISSED)) {
    return only ? (
      <Button
        variant="primary"
        disabled
        aria-label={
          only.length === 0
            ? t("practice.filteredNone")
            : t("practice.filteredTooFew", {
                n: PRACTICE_MIN_MISSED,
              })
        }
      >
        {t("practice.button")}
      </Button>
    ) : null;
  }

  return (
    <>
      <Button
        variant="primary"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        {t("practice.button")}
      </Button>
      {open && (
        <PracticeChooserDialog
          ways={ways}
          only={only}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
