"use client";

import Link from "next/link";
import { useState } from "react";

import { useStrings } from "@/i18n/StringsProvider";
import type { PackShell } from "@/packs/types";

import { Button } from "../../components/ui/Button";
import { Dialog } from "../../components/ui/Dialog";

import t from "../../components/title.module.css";

/**
 * The Single player area's small Credits link: it opens a dialog with the
 * pack's credit lines (author, name and licence, each linked to its source),
 * and a link to the Credits page for everything else.
 * Nothing shows when the pack has no credits.
 */
export function CreditsLink({
  pack,
  className,
}: {
  pack: PackShell;
  className?: string;
}) {
  const strings = useStrings();

  const [open, setOpen] = useState(false);
  const credits = pack.meta.credits ?? [];

  if (credits.length === 0) {
    return null;
  }

  return (
    <>
      <Button
        className={`${t.creditsLink} ${className ?? ""}`}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        {strings.title.credits}
      </Button>
      {open && (
        <Dialog
          title={strings.title.creditsTitle}
          closeLabel={strings.title.close}
          onClose={() => setOpen(false)}
          className={t.creditsDialog}
        >
          <p className={t.creditsLead}>{strings.creditsLabel}</p>
          <ul className={t.creditsList}>
            {credits.map((c) => (
              <li key={c.url}>
                <a href={c.url} target="_blank" rel="noreferrer">
                  {c.author}, {c.name}
                </a>{" "}
                ({c.licence})
              </li>
            ))}
          </ul>
          <Link href="/credits" className={t.allCredits}>
            {strings.title.allCredits}
          </Link>
        </Dialog>
      )}
    </>
  );
}
