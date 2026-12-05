"use client";

import { useRouter } from "next/navigation";

import type { DeleteFailure } from "@/features/account/deleteAccount";
import type { InterfaceLang } from "@/i18n/interfaceLang";

import { DeleteAccountDialog } from "../features/account/DeleteAccountDialog";
import { PlayerLangDialog } from "../features/account/PlayerLangDialog";
import { UsernameDialog } from "../features/account/UsernameDialog";
import { VersusRecordDialog } from "../features/versus/VersusRecordDialog";

/** The dialogs the account menu opens, one at a time. */
export type MenuDialog = "record" | "username" | "playerLang" | "delete";

/** The account menu's open dialog, if any: the versus record, username, player language or delete account. */
export function MenuDialogs({
  dialog,
  username,
  playerLang,
  onClose,
  deleteAccount,
}: {
  dialog: MenuDialog | null;
  username: string;
  playerLang: InterfaceLang;
  onClose: () => void;
  /** Null once the account is deleted, else why it wasn't (`Account.deleteAccount`). */
  deleteAccount: () => Promise<DeleteFailure | null>;
}) {
  const router = useRouter();

  switch (dialog) {
    case null:
      return null;
    case "record":
      return <VersusRecordDialog onClose={onClose} />;
    case "username":
      return <UsernameDialog username={username} onClose={onClose} />;
    case "playerLang":
      return <PlayerLangDialog playerLang={playerLang} onClose={onClose} />;
    case "delete":
      return (
        <DeleteAccountDialog
          onClose={onClose}
          onDelete={async () => {
            const failure = await deleteAccount();

            if (!failure) {
              // Signed out now: the page renders again with SIGN IN here, and the player lands on the hub.
              onClose();
              router.push("/");
            }

            return failure;
          }}
        />
      );
  }
}
