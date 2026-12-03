"use client";

import { useRouter } from "next/navigation";
import { useCallback, useId, useRef, useState } from "react";

import { fill, strings } from "@/i18n/strings";
import type { Account } from "@/lib/useAccount";

import { AccountChip } from "./AccountChip";
import { AccountMenu } from "./AccountMenu";
import { DeleteAccountDialog } from "./DeleteAccountDialog";
import { useScreenAccount } from "./ScreenAccount";
import { SignInButton } from "./SignInButton";
import { Menu } from "./ui/Menu";
import { VersusRecordDialog } from "./VersusRecordDialog";
import { useWordbookHref } from "./wordbook/useWordbookHref";

import a from "./account.module.css";

/** The dialogs the account menu opens, one at a time. */
type MenuDialog = "record" | "delete";

/**
 * The top bar's corner: SIGN IN for a guest, or the account chip with a
 * menu to the wordbook and the versus record, to link sign-in methods, sign
 * out and delete the account. On a phone each is one square button: a
 * person icon, or the account's initial. The menu opens by itself on return
 * from linking a provider.
 */
export function AccountCorner({
  account,
  packId,
  onOpenSignIn,
}: {
  account: Account;
  packId: string;
  onOpenSignIn: () => void;
}) {
  const [menuOpenState, setMenuOpen] = useState(false);
  // The menu opens one dialog at a time: the versus record or delete account.
  const [dialog, setDialog] = useState<MenuDialog | null>(null);
  const [signOutFailed, setSignOutFailed] = useState(false);
  const router = useRouter();
  const chip = useRef<HTMLButtonElement>(null);
  const { user, linkResult, clearLinkResult } = account;
  const menuOpen = menuOpenState || linkResult != null;
  const noteId = useId();
  const { missedCount: missed } = useScreenAccount();
  const wordbookHref = useWordbookHref(packId);
  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    setSignOutFailed(false);
    clearLinkResult();
  }, [clearLinkResult]);

  if (!user) {
    return <SignInButton onClick={onOpenSignIn} />;
  }

  const accountAria = fill(strings.account.accountAria, { name: user.name });

  const openDialog = (next: MenuDialog) => {
    // The dialog hands focus back to what had it when it opened: the chip,
    // not the menu item that is about to go.
    chip.current?.focus();
    setDialog(next);
  };

  return (
    <>
      <Menu
        label={accountAria}
        describedBy={noteId}
        align="end"
        open={menuOpen}
        onOpenChange={(open) => (open ? setMenuOpen(true) : closeMenu())}
        className={a.menu}
        trigger={
          <AccountChip ref={chip} name={user.name} aria-label={accountAria} />
        }
      >
        <AccountMenu
          name={user.name}
          noteId={noteId}
          linked={user.providers}
          missed={missed}
          wordbookHref={wordbookHref}
          linkResult={linkResult}
          onLink={account.linkProvider}
          onOpenRecord={() => openDialog("record")}
          signOutFailed={signOutFailed}
          onSignOut={async () => {
            // Signed out, the page renders again as a guest's; otherwise the menu says so.
            setSignOutFailed(!(await account.signOut()));
          }}
          onOpenDelete={() => openDialog("delete")}
        />
      </Menu>
      {dialog === "record" && (
        <VersusRecordDialog onClose={() => setDialog(null)} />
      )}
      {dialog === "delete" && (
        <DeleteAccountDialog
          onClose={() => setDialog(null)}
          onDelete={async () => {
            const failure = await account.deleteAccount();

            if (!failure) {
              // Signed out now: the page renders again with SIGN IN here, and the player lands on the hub.
              setDialog(null);
              router.push("/");
            }

            return failure;
          }}
        />
      )}
    </>
  );
}
