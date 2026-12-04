"use client";

import { useLayoutEffect, useState } from "react";

import { PRACTICE_MIN_MISSED } from "@/config/game";
import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";
import type { LanguagePack } from "@/packs/types";

import { Button } from "../../components/ui/Button";
import { PracticeChooserDialog } from "./PracticeChooser";
import { usePracticeWays } from "./usePracticeWays";

/**
 * PRACTISE MISSED WORDS in Stik's weekly summary on the Wordbook: opens a
 * chooser of the ways the account missed words, each with its count. A way
 * with enough missed items opens that duel's ready screen set to practise.
 * Shown only when at least one way has enough. While the Wordbook's MISSED
 * tab is filtered, `only` is its matches: counts and the duel's draw use just
 * those, and the button stays, disabled, when no way has enough. Null `only`
 * means no filter; "loading" is a filter whose matches haven't arrived, which
 * keeps the button disabled without fetching the missed lists again. It is
 * disabled, too, while the missed lists load.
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
  const strings = useStrings();

  const ways = usePracticeWays(pack, userId, only);
  const [open, setOpen] = useState(false);

  // The Wordbook is kept (hidden) while its practice duel plays: come back to
  // it with the chooser closed.
  useLayoutEffect(() => () => setOpen(false), []);

  // Disabled until the counts arrive, so the phone's strip (sized by its
  // content) already holds the button and the list under it stays put. Not
  // busy: offline the counts never come, and practice just stays off.
  if (!ways || only === "loading") {
    return (
      <Button variant="primary" disabled aria-busy={only === "loading"}>
        {strings.practice.button}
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
            ? strings.practice.filteredNone
            : fill(strings.practice.filteredTooFew, {
                n: PRACTICE_MIN_MISSED,
              })
        }
      >
        {strings.practice.button}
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
        {strings.practice.button}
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
