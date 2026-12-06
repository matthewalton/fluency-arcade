"use client";

import { useTranslations } from "next-intl";

import { useHotkey } from "@/lib/useHotkey";

import { useMenuScreen } from "../../components/MenuScreen";
import { Button } from "../../components/ui/Button";
import { type CardFace, HubCard, HubCardFace } from "./HubCard";

import n from "../../components/nav.module.css";

/**
 * The hub's VERSUS card. Versus is for accounts only (#519): a guest's card
 * says so, and it and its V key open the sign-in dialog, as the DAILY card
 * does; an account's card opens the Versus area.
 */
export function VersusCard(face: CardFace) {
  const { account, openSignIn } = useMenuScreen();

  return account.user ? (
    <HubCard href="/versus" hotkey="v" className={n.cardVersus} {...face} />
  ) : (
    <GuestVersusCard face={face} openSignIn={openSignIn} />
  );
}

function GuestVersusCard({
  face,
  openSignIn,
}: {
  face: CardFace;
  openSignIn: () => void;
}) {
  const t = useTranslations();

  useHotkey("v", openSignIn);

  return (
    <Button className={`${n.card} ${n.cardVersus}`} onClick={openSignIn}>
      <HubCardFace {...face} line={t("nav.versusGuestLine")} />
    </Button>
  );
}
