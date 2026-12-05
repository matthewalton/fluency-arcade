"use client";

import type { ReactNode } from "react";

import { hubDailyStatus } from "@/features/daily/daily";
import type { HubData } from "@/features/hub/server/data/hub";

import { MenuScreen } from "../../components/MenuScreen";
import { TopBar } from "../../components/TopBar";
import { AccountCorner } from "../account/AccountCorner";
import { DailyCard } from "../daily/DailyCard";
import { HubCards } from "./HubCards";
import { HubCoach } from "./HubCoach";

/**
 * `/` once a language is chosen: the hub, Stik's coach strip over its cards,
 * and the Privacy, Terms and Credits links under them. `hasDaily`: whether
 * the pack has a daily set today (the DAILY card stays without one, at a
 * streak of 0, so the cards never shift); `hub`: the account's daily status and
 * Stik's tip; both read on the server, so the hub's first render has them.
 * `brand` and `legalLinks` are the server's `Brand` and `LegalLinks`.
 */
export function HubScreen({
  hasDaily,
  hub,
  brand,
  legalLinks,
}: {
  hasDaily: boolean;
  hub: HubData;
  brand: ReactNode;
  legalLinks: ReactNode;
}) {
  return (
    <MenuScreen
      bar={({ pack, account, openSignIn }) => (
        <TopBar
          lead={brand}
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
            packId={pack.meta.id}
            daily={
              <DailyCard
                status={hubDailyStatus(hub.daily, hasDaily)}
                serverNow={hub.now}
                onOpenSignIn={openSignIn}
              />
            }
          />
          {legalLinks}
        </>
      )}
    </MenuScreen>
  );
}
