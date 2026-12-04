"use client";

import { useState } from "react";

import type { VersusRecord } from "@/features/versus/versusRecord";
import { fill, strings } from "@/i18n/strings";
import { dateText } from "@/lib/dates";

import { Button } from "../../components/ui/Button";
import { VersusRecordDialog } from "./VersusRecordDialog";

import ar from "../../components/area.module.css";

const s = strings.versusArea;

/** Latest matches the VERSUS RECORD slot lists on a desktop; a phone hides the third (area.module.css). */
const RECENT_SHOWN = 3;

/** The account's versus record as the page read it; "failed" when it couldn't be read, null for none. */
export type SlotRecord = VersusRecord | null | "failed";

/**
 * The account's versus record in short: won and lost, and the latest
 * matches (RECENT_SHOWN, one fewer on a phone). FULL RECORD opens the account menu's
 * record dialog.
 */
export function RecordSlot({ record: read }: { record: SlotRecord }) {
  const [open, setOpen] = useState(false);
  const failed = read === "failed";
  const record = !failed && read && read.played > 0 ? read : null;

  return (
    <>
      <div className={ar.darkHead}>
        <h2 id="versus-record" className={ar.darkTitle}>
          {strings.versusRecord.title}
        </h2>
        {record && (
          <span className={ar.tally}>
            <span className={ar.won}>{fill(s.wins, { n: record.won })}</span>
            {" · "}
            <span className={ar.lost}>
              {fill(s.losses, { n: record.lost })}
            </span>
          </span>
        )}
      </div>
      {failed && (
        <p className={ar.darkBody} role="alert">
          {s.recordFailed}
        </p>
      )}
      {!failed && !record && (
        <p className={ar.darkBody}>{strings.versusRecord.empty}</p>
      )}
      {record && (
        <ol className={ar.recent} aria-label={strings.versusRecord.recent}>
          {record.recent.slice(0, RECENT_SHOWN).map((m, i) => (
            // Fixed while shown, so the index is a stable key.
            <li key={i} className={ar.match}>
              <span className={m.won ? ar.won : m.drawn ? ar.drawn : ar.lost}>
                {m.won
                  ? strings.versusRecord.won
                  : m.drawn
                    ? strings.versusRecord.draw
                    : strings.versusRecord.lost}
              </span>
              <span className={ar.rival}>
                {fill(s.versusRival, {
                  name: (m.rival ?? strings.versus.guest).toUpperCase(),
                })}
              </span>
              <span className={ar.when}>{dateText(m.endedAt)}</span>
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
          {s.fullRecord}
        </Button>
      )}
      {open && <VersusRecordDialog onClose={() => setOpen(false)} />}
    </>
  );
}
