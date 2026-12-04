"use client";

import { useState } from "react";

import type { DeleteFailure } from "@/features/account/deleteAccount";
import { useStrings } from "@/i18n/StringsProvider";

import { Button } from "../../components/ui/Button";
import { Dialog } from "../../components/ui/Dialog";

import a from "./account.module.css";

/**
 * Asks before deleting the account, opened from the account menu. On
 * success the account is gone and whoever opened this moves on as a guest;
 * on failure it stays open and says why, with the account untouched.
 */
export function DeleteAccountDialog({
  onClose,
  onDelete,
}: {
  onClose: () => void;
  /** Null once the account is deleted, else why it wasn't. */
  onDelete: () => Promise<DeleteFailure | null>;
}) {
  const strings = useStrings();
  const s = strings.account.delete;

  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<DeleteFailure | null>(null);

  const confirm = async () => {
    setBusy(true);
    setFailure(null);
    let result: DeleteFailure | null;

    try {
      result = await onDelete();
    } catch {
      result = "failed";
    }

    // On success the account menu, and this dialog with it, unmounts.
    if (result) {
      setBusy(false);
      setFailure(result);
    }
  };

  return (
    <Dialog
      title={s.title}
      closeLabel={strings.title.close}
      onClose={onClose}
      className={a.deleteDialog}
    >
      <p className={a.body}>{s.body}</p>
      {failure && (
        <p className={a.linkError} role="alert">
          {failure === "signInAgain" ? s.signInAgain : s.failed}
        </p>
      )}
      <div className={a.dialogActions}>
        <Button
          variant="outlined"
          className={a.dialogCancel}
          disabled={busy}
          onClick={onClose}
        >
          {s.cancel}
        </Button>
        <Button
          variant="outlined"
          className={a.deleteConfirm}
          disabled={busy}
          aria-busy={busy || undefined}
          onClick={() => void confirm()}
        >
          {busy ? s.deleting : s.confirm}
        </Button>
      </div>
    </Dialog>
  );
}
