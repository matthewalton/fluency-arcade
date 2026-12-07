"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import type { Account } from "@/features/account/useAccount";

import { useScreenAccount } from "../../components/ScreenAccount";
import { Menu } from "../../components/ui/Menu";
import { useWordbookHref } from "../wordbook/useWordbookHref";
import { AccountChip } from "./AccountChip";
import { AccountMenu } from "./AccountMenu";

import a from "./account.module.css";

/** A signed-in corner: the account chip, opening the account menu's shortcuts and SIGN OUT. */
export function AccountMenuButton({
  account,
  name,
  packId,
}: {
  account: Account;
  /** The signed-in account's name. */
  name: string;
  packId: string;
}) {
  const t = useTranslations();

  const [signOutFailed, setSignOutFailed] = useState(false);
  const { missedCount: missed, daily } = useScreenAccount();
  const wordbookHref = useWordbookHref(packId);
  const accountAria = t("account.accountAria", { name });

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
      trigger={<AccountChip name={name} aria-label={accountAria} />}
    >
      <AccountMenu
        name={name}
        missed={missed}
        wordbookHref={wordbookHref}
        daily={daily}
        signOutFailed={signOutFailed}
        onSignOut={async () => {
          // Signed out, the page renders again as a guest's; otherwise the menu says so.
          setSignOutFailed(!(await account.signOut()));
        }}
      />
    </Menu>
  );
}
