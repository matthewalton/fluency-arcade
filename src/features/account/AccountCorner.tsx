"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import type { Account } from "@/features/account/useAccount";
import type { PackShell } from "@/packs/types";

import { useMenuScreen } from "../../components/MenuScreen";
import { useScreenAccount } from "../../components/ScreenAccount";
import { Menu } from "../../components/ui/Menu";
import { useWordbookHref } from "../wordbook/useWordbookHref";
import { AccountChip } from "./AccountChip";
import { AccountMenu } from "./AccountMenu";
import { SignInButton } from "./SignInButton";

import a from "./account.module.css";

/**
 * The top bar's corner: SIGN IN for a guest, or the account chip with the
 * account menu's shortcuts and SIGN OUT. On a phone each is one square
 * button: a person icon, or the account's initial.
 */
function AccountCorner({
  account,
  pack,
  onOpenSignIn,
}: {
  account: Account;
  pack: PackShell;
  onOpenSignIn: () => void;
}) {
  const t = useTranslations();

  const [signOutFailed, setSignOutFailed] = useState(false);
  const { user } = account;
  const { missedCount: missed, daily } = useScreenAccount();
  const wordbookHref = useWordbookHref(pack.meta.id);

  if (!user) {
    return <SignInButton onClick={onOpenSignIn} />;
  }

  const accountAria = t("account.accountAria", { name: user.name });

  return (
    <Menu
      label={accountAria}
      align="end"
      onOpenChange={(open) => {
        if (!open) {
          setSignOutFailed(false);
        }
      }}
      className={a.menu}
      trigger={<AccountChip name={user.name} aria-label={accountAria} />}
    >
      <AccountMenu
        name={user.name}
        missed={missed}
        wordbookHref={wordbookHref}
        daily={daily}
        pack={pack}
        signOutFailed={signOutFailed}
        onSignOut={async () => {
          // Signed out, the page renders again as a guest's; otherwise the menu says so.
          setSignOutFailed(!(await account.signOut()));
        }}
      />
    </Menu>
  );
}

/** A menu screen's corner, for the account and pack of the screen around it (`useMenuScreen`). */
export function MenuAccountCorner() {
  const { pack, account, openSignIn } = useMenuScreen();

  return (
    <AccountCorner account={account} pack={pack} onOpenSignIn={openSignIn} />
  );
}
