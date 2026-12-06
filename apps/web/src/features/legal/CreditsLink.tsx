"use client";

import type { PackShell } from "@fluency-arcade/core/packs/types";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "../../components/ui/Button";
import { Dialog } from "../../components/ui/Dialog";

import tm from "../../components/title.module.css";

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
  const t = useTranslations();

  const [open, setOpen] = useState(false);
  const credits = pack.meta.credits ?? [];

  if (credits.length === 0) {
    return null;
  }

  return (
    <>
      <Button
        className={`${tm.creditsLink} ${className ?? ""}`}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        {t("title.credits")}
      </Button>
      {open && (
        <Dialog
          title={t("title.creditsTitle")}
          closeLabel={t("title.close")}
          onClose={() => setOpen(false)}
          className={tm.creditsDialog}
        >
          <p className={tm.creditsLead}>{t("creditsLabel")}</p>
          <ul className={tm.creditsList}>
            {credits.map((c) => (
              <li key={c.url}>
                <a href={c.url} target="_blank" rel="noreferrer">
                  {c.author}, {c.name}
                </a>{" "}
                ({c.licence})
              </li>
            ))}
          </ul>
          <Link href="/credits" className={tm.allCredits}>
            {t("title.allCredits")}
          </Link>
        </Dialog>
      )}
    </>
  );
}
