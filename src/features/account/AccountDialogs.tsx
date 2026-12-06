"use client";

import { useRouter } from "next/navigation";

import type { FreshSessionFailure } from "@/features/account/deleteAccount";

import { DeleteAccountDialog } from "./DeleteAccountDialog";
import { UsernameDialog } from "./UsernameDialog";

/** The dialogs the account page opens, one at a time. */
export type AccountDialog = "username" | "delete";

/** The account page's open dialog, if any: the username or delete account. */
export function AccountDialogs({
  dialog,
  username,
  onClose,
  deleteAccount,
}: {
  dialog: AccountDialog | null;
  username: string;
  onClose: () => void;
  /** Null once the account is deleted, else why it wasn't (`Account.deleteAccount`). */
  deleteAccount: () => Promise<FreshSessionFailure | null>;
}) {
  const router = useRouter();

  switch (dialog) {
    case null:
      return null;
    case "username":
      return <UsernameDialog username={username} onClose={onClose} />;
    case "delete":
      return (
        <DeleteAccountDialog
          onClose={onClose}
          onDelete={async () => {
            const failure = await deleteAccount();

            if (!failure) {
              // Signed out now: the player lands on the hub, with SIGN IN in the corner.
              onClose();
              router.push("/");
            }

            return failure;
          }}
        />
      );
  }
}
