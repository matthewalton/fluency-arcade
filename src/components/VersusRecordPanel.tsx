"use client";

import { strings } from "@/i18n/strings";

import type { MenuProps } from "./MenuScreen";
import { Button } from "./ui/Button";
import { RecordSlot } from "./VersusRecordSlot";

import ar from "./area.module.css";
import g from "./versusPick.module.css";

/**
 * The Versus area's versus record, under JOIN: the title alone while the
 * session loads, the record for an account, a line and SIGN IN for a guest.
 */
export function VersusRecordPanel({
  account,
  openSignIn,
}: Pick<MenuProps, "account" | "openSignIn">) {
  return (
    <section
      className={`${ar.dark} ${ar.record} ${g.record}`}
      aria-labelledby="versus-record"
    >
      {account.pending ? (
        <h2 id="versus-record" className={ar.darkTitle}>
          {strings.versusRecord.title}
        </h2>
      ) : account.user ? (
        <RecordSlot key={account.user.id} />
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
