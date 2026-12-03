"use client";

import { useEffect, useState } from "react";

import { fill, strings } from "@/i18n/strings";
import { dateText } from "@/lib/dates";
import type { VersusRecord } from "@/lib/versusRecord";
import { loadVersusRecord } from "@/server/versusRecord";

import { Button } from "./ui/Button";
import { VersusRecordDialog } from "./VersusRecordDialog";

import ar from "./area.module.css";

const s = strings.versusArea;

/** Latest matches the VERSUS RECORD slot lists on a desktop; a phone hides the third (area.module.css). */
const RECENT_SHOWN = 3;

/** A ready record is null for a guest; the slot only loads for an account, so it reads as no matches. */
type Load =
  | { status: "loading" }
  | { status: "failed" }
  | { status: "ready"; record: VersusRecord | null };

/** Loads the signed-in account's versus record once. */
function useRecordLoad(): Load {
  const [load, setLoad] = useState<Load>({ status: "loading" });

  useEffect(() => {
    let live = true;
    const load = async () => {
      try {
        const record = await loadVersusRecord();

        if (live) {
          setLoad({ status: "ready", record });
        }
      } catch {
        if (live) {
          setLoad({ status: "failed" });
        }
      }
    };

    void load();

    return () => {
      live = false;
    };
  }, []);

  return load;
}

/**
 * The account's versus record in short: won and lost, and the latest
 * matches (RECENT_SHOWN, one fewer on a phone). FULL RECORD opens the account menu's
 * record dialog.
 */
export function RecordSlot() {
  const load = useRecordLoad();
  const [open, setOpen] = useState(false);

  const record =
    load.status === "ready" && load.record && load.record.played > 0
      ? load.record
      : null;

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
      {load.status === "loading" && (
        <p className={ar.status}>{strings.versusRecord.loading}</p>
      )}
      {load.status === "failed" && (
        <p className={ar.darkBody} role="alert">
          {s.recordFailed}
        </p>
      )}
      {load.status === "ready" && !record && (
        <p className={ar.darkBody}>{strings.versusRecord.empty}</p>
      )}
      {record && (
        <ol className={ar.recent} aria-label={strings.versusRecord.recent}>
          {record.recent.slice(0, RECENT_SHOWN).map((m, i) => (
            // Fixed while shown, so the index is a stable key.
            <li key={i} className={ar.match}>
              <span className={m.won ? ar.won : ar.lost}>
                {m.won ? strings.versusRecord.won : strings.versusRecord.lost}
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
