"use client";

import { useTranslations } from "next-intl";
import { useId, useRef, useState } from "react";

import type { Account } from "@/features/account/useAccount";

import { type MenuDialog, MenuDialogs } from "../../components/MenuDialogs";
import { useMenuScreen } from "../../components/MenuScreen";
import { useScreenAccount } from "../../components/ScreenAccount";
import { Menu } from "../../components/ui/Menu";
import { useWordbookHref } from "../wordbook/useWordbookHref";
import { AccountChip } from "./AccountChip";
import { AccountMenu } from "./AccountMenu";
import { SignInButton } from "./SignInButton";

import a from "./account.module.css";

/**
 * The top bar's corner: SIGN IN for a guest, or the account chip with a
 * menu to the wordbook, the versus record and the username, to link sign-in methods, sign
 * out and delete the account. On a phone each is one square button: a
 * person icon, or the account's initial. The menu opens by itself on return
 * from linking a provider.
 */
function AccountCorner({
  account,
  packId,
  onOpenSignIn,
}: {
  account: Account;
  packId: string;
  onOpenSignIn: () => void;
}) {
  const t = useTranslations();

  const [menuOpenState, setMenuOpen] = useState(false);
  // The menu opens one dialog at a time: the versus record, username, player language or delete account.
  const [dialog, setDialog] = useState<MenuDialog | null>(null);
  const [signOutFailed, setSignOutFailed] = useState(false);
  const chip = useRef<HTMLButtonElement>(null);
  const { user, linkResult, clearLinkResult } = account;
  const menuOpen = menuOpenState || linkResult != null;
  const noteId = useId();
  const { missedCount: missed } = useScreenAccount();
  const wordbookHref = useWordbookHref(packId);
  const closeMenu = () => {
    setMenuOpen(false);
    setSignOutFailed(false);
    clearLinkResult();
  };

  if (!user) {
    return <SignInButton onClick={onOpenSignIn} />;
  }

  const accountAria = t("account.accountAria", { name: user.name });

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
          username={user.username}
          playerLang={user.playerLang}
          noteId={noteId}
          linked={user.providers}
          missed={missed}
          wordbookHref={wordbookHref}
          linkResult={linkResult}
          onLink={account.linkProvider}
          onOpenRecord={() => openDialog("record")}
          onOpenUsername={() => openDialog("username")}
          onOpenPlayerLang={() => openDialog("playerLang")}
          signOutFailed={signOutFailed}
          onSignOut={async () => {
            // Signed out, the page renders again as a guest's; otherwise the menu says so.
            setSignOutFailed(!(await account.signOut()));
          }}
          onOpenDelete={() => openDialog("delete")}
        />
      </Menu>
      <MenuDialogs
        dialog={dialog}
        username={user.username}
        playerLang={user.playerLang}
        onClose={() => setDialog(null)}
        deleteAccount={account.deleteAccount}
      />
    </>
  );
}

/** A menu screen's corner, for the account and pack of the screen around it (`useMenuScreen`). */
export function MenuAccountCorner() {
  const { pack, account, openSignIn } = useMenuScreen();

  return (
    <AccountCorner
      account={account}
      packId={pack.meta.id}
      onOpenSignIn={openSignIn}
    />
  );
}
