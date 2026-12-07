"use client";

import dynamic from "next/dynamic";

import type { Account } from "@/features/account/useAccount";

import { useMenuScreen } from "../../components/MenuScreen";
import { SignInButton } from "./SignInButton";

/*
 * Only an account has the menu, so a guest's page (the language step, a
 * guest's hub) never fetches its code, Radix's menu and floating-ui included.
 * It still renders on the server, so the chip is there at first paint. No
 * `loading` (unlike `Dialog`): the chip first mounts in a server render, whose
 * chunk is preloaded, or a navigation, which is a transition that keeps the old
 * screen until the code arrives; a null fallback would make the chip pop in.
 */
const AccountMenuButton = dynamic(
  async () => (await import("./AccountMenuButton")).AccountMenuButton,
);

/**
 * The top bar's corner: SIGN IN for a guest, or the account chip with the
 * account menu's shortcuts and SIGN OUT. On a phone each is one square
 * button: a person icon, or the account's initial.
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
  const { user } = account;

  if (!user) {
    return <SignInButton onClick={onOpenSignIn} />;
  }

  return (
    <AccountMenuButton account={account} name={user.name} packId={packId} />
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
