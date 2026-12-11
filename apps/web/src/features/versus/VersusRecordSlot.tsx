"use client";

import type { VersusRecord } from "@fluency-arcade/core/features/versus/versusRecord";
import { dateText } from "@fluency-arcade/core/lib/dayText";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "../../components/ui/Button";
import { VersusRecordDialog } from "./VersusRecordDialog";

import ar from "../../components/area.module.css";

/** Latest matches the VERSUS RECORD slot lists on a desktop; a phone hides the third (area.module.css). */
const RECENT_SHOWN = 3;

/** The account's versus record as the page read it; "failed" when it couldn't be read, null for none. */
export type SlotRecord = VersusRecord | null | "failed";

/**
 * The rating in the current pack, then won and lost once there is a match,
 * and drawn once there is a draw (as the full record shows it).
 */
function Tally({ record }: { record: VersusRecord }) {
  const t = useTranslations();

  return (
    <span className={ar.tally}>
      {t("versusArea.rating", { n: record.rating })}
      {record.played > 0 && (
        <>
          {" · "}
          <span className={ar.won}>
            {t("versusArea.wins", { n: record.won })}
          </span>
          {" · "}
          <span className={ar.lost}>
            {t("versusArea.losses", { n: record.lost })}
          </span>
          {record.drawn > 0 && (
            <>
              {" · "}
              <span className={ar.drawn}>
                {t("versusArea.draws", { n: record.drawn })}
              </span>
            </>
          )}
        </>
      )}
    </span>
  );
}

/**
 * The account's versus record in short: the rating, won, lost and drawn, and
 * the latest matches (RECENT_SHOWN, one fewer on a phone). FULL RECORD opens
 * the whole record in a dialog.
 */
export function RecordSlot({ record: read }: { record: SlotRecord }) {
  const t = useTranslations();
  const lang = useLocale();

  const [open, setOpen] = useState(false);
  const failed = read === "failed";
  const record = !failed && read && read.played > 0 ? read : null;

  return (
    <>
      <div className={ar.darkHead}>
        <h2 id="versus-record" className={ar.darkTitle}>
          {t("versusRecord.title")}
        </h2>
        {!failed && read && <Tally record={read} />}
      </div>
      {failed && (
        <p className={ar.darkBody} role="alert">
          {t("versusArea.recordFailed")}
        </p>
      )}
      {!failed && !record && (
        <p className={ar.darkBody}>{t("versusRecord.empty")}</p>
      )}
      {record && (
        <ol className={ar.recent} aria-label={t("versusRecord.recent")}>
          {record.recent.slice(0, RECENT_SHOWN).map((m, i) => (
            // Fixed while shown, so the index is a stable key.
            <li key={i} className={ar.match}>
              <span className={m.won ? ar.won : m.drawn ? ar.drawn : ar.lost}>
                {m.won
                  ? t("versusRecord.won")
                  : m.drawn
                    ? t("versusRecord.draw")
                    : t("versusRecord.lost")}
              </span>
              <span className={ar.rival}>
                {t("versusArea.versusRival", {
                  name: (m.rival ?? t("versus.guest")).toUpperCase(),
                })}
              </span>
              <span className={ar.when}>{dateText(m.endedAt, lang, t)}</span>
            </li>
          ))}
        </ol>
      )}
      {record && (
        <Button
          variant="outlined"
          className={ar.fullRecord}
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          {t("versusArea.fullRecord")}
        </Button>
      )}
      {open && <VersusRecordDialog onClose={() => setOpen(false)} />}
    </>
  );
}
