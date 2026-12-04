"use client";

import type { HubData } from "@/server/data/hub";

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
 * the pack has a daily set today; `hub`: the account's daily status and
 * Stik's tip; both read on the server, so the hub's first render has them.
 */
export function HubScreen({
  hasDaily,
  hub,
}: {
  hasDaily: boolean;
  hub: HubData;
}) {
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
      {({ pack, content, account, openSignIn }) => (
        <>
          {/* Keyed by the server render: a hub loaded again plays Stik's
              arrival again, even for the same tip; one the router restores
              from its cache keeps the tip as it was. */}
          <HubCoach
            key={hub.now}
            shell={pack}
            content={content}
            tip={hub.tip}
            userId={account.user?.id ?? null}
            onOpenSignIn={openSignIn}
          />
          <HubCards
            daily={
              hasDaily && (
                <DailyCard
                  status={hub.daily}
                  serverNow={hub.now}
                  onOpenSignIn={openSignIn}
                />
              )
            }
          />
          <LegalLinks />
        </>
      )}
    </MenuScreen>
  );
}
