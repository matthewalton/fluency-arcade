"use client";

import { useState } from "react";
import { strings } from "@/i18n/strings";
import type { LanguagePack } from "@/packs/types";
import t from "./title.module.css";
import { Button } from "./ui/Button";
import { Dialog } from "./ui/Dialog";

/**
 * The Single player area's small Credits link: it opens a dialog with the
 * pack's credit lines (author, name and licence, each linked to its source).
 * Nothing shows when the pack has no credits.
 */
export function CreditsLink({ pack, className }: { pack: LanguagePack; className?: string }) {
  const [open, setOpen] = useState(false);
  const credits = pack.meta.credits ?? [];
  if (credits.length === 0) return null;

  return (
    <>
      <Button className={`${t.creditsLink} ${className ?? ""}`} aria-haspopup="dialog" onClick={() => setOpen(true)}>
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
        </Dialog>
      )}
    </>
  );
}
