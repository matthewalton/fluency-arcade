"use client";

import type { Account } from "@/lib/useAccount";

import { AccountCorner } from "./AccountCorner";
import { Brand } from "./Brand";
import { DailyCard } from "./DailyCard";
import { HubCards } from "./HubCards";
import { HubCoach } from "./HubCoach";
import { LegalLinks } from "./LegalLinks";
import { MenuScreen } from "./MenuScreen";
import { TopBar } from "./TopBar";

/**
 * `/` once a language is chosen: the hub, Stik's coach strip over its cards,
 * and the Privacy, Terms and Credits links under them. `hasDaily`: whether
 * the pack has a daily set today, worked out on the server.
 */
export function HubScreen({ hasDaily }: { hasDaily: boolean }) {
  return (
    <MenuScreen
      bar={({ pack, account, openSignIn }) => (
        <TopBar
          lead={<Brand place="topBar" />}
          account={
            <AccountCorner
              account={account}
              packId={pack.meta.id}
              onOpenSignIn={openSignIn}
            />
          }
        />
      )}
    >
      {({ content, pack, account, openSignIn }) => (
        <>
          <HubCoach
            content={content}
            packId={pack.meta.id}
            account={account}
            onOpenSignIn={openSignIn}
          />
          <Hub
            hasDaily={hasDaily}
            packId={pack.meta.id}
            account={account}
            onOpenSignIn={openSignIn}
          />
          <LegalLinks />
        </>
      )}
    </MenuScreen>
  );
}

/** The hub's cards, and the daily challenge's card when the pack has a daily set. */
function Hub({
  hasDaily,
  packId,
  account,
  onOpenSignIn,
}: {
  hasDaily: boolean;
  packId: string;
  account: Account;
  onOpenSignIn: () => void;
}) {
  return (
    <HubCards
      daily={
        hasDaily && (
          <DailyCard
            packId={packId}
            account={account}
            onOpenSignIn={onOpenSignIn}
          />
        )
      }
    />
  );
}
