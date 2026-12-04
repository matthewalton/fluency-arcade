"use client";

import { useStrings } from "@/i18n/StringsProvider";

import type { MenuProps } from "../../components/MenuScreen";
import { Button } from "../../components/ui/Button";
import { RecordSlot, type SlotRecord } from "./VersusRecordSlot";

import ar from "../../components/area.module.css";
import g from "./versusPick.module.css";

/**
 * The Versus area's versus record, under JOIN: the record for an account
 * (`record`, read with the page), a line and SIGN IN for a guest.
 */
export function VersusRecordPanel({
  account,
  openSignIn,
  record,
}: Pick<MenuProps, "account" | "openSignIn"> & { record: SlotRecord }) {
  const strings = useStrings();

  return (
    <section
      className={`${ar.dark} ${ar.record} ${g.record}`}
      aria-labelledby="versus-record"
    >
      {account.user ? (
        <RecordSlot record={record} />
      ) : (
        <div className={ar.guestRow}>
          <h2 id="versus-record" className={ar.darkTitle}>
            {strings.versusRecord.title}
          </h2>
          <p className={ar.darkBody}>{strings.versusArea.recordGuest}</p>
          <Button variant="outlined" className={ar.signIn} onClick={openSignIn}>
            {strings.account.signIn}
          </Button>
        </div>
      )}
    </section>
  );
}
