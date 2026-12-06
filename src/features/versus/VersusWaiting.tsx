"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";

import { playSound } from "@/features/sound/sound";
import {
  mayChangeSettings,
  otherSeat,
  type RoomSnapshot,
  type Seat,
} from "@/features/versus/versus";
import type { RoomChoice } from "@/features/versus/versusRounds";
import type { LanguagePack, PackShell } from "@/packs/types";

import { SoundButton } from "../sound/SoundButton";
import { FaceOff } from "./FaceOff";
import { RoomCodeRow } from "./RoomCodeRow";
import { RoomSettingsLine } from "./RoomSettings";
import { SearchingRow } from "./SearchingRow";

import n from "../../components/nav.module.css";
import v from "./versus.module.css";

/**
 * The waiting room: two player cards face off; the code and its link wait
 * under them until the friend joins (in an open room, FINDING AN OPPONENT…
 * and CANCEL instead, with PLAY A BOT in the empty card after a while), over
 * the room's settings, which PLAYER 1 may CHANGE until then (not while
 * searching: that would change who matches whom).
 */
export function VersusWaiting({
  snapshot,
  seat,
  pack,
  content,
  onChange,
  onLeave,
}: {
  snapshot: RoomSnapshot;
  seat: Seat;
  pack: PackShell;
  content: LanguagePack | null;
  onChange: (settings: RoomChoice) => Promise<void>;
  onLeave: () => void;
}) {
  const t = useTranslations();

  const rival = otherSeat(seat);
  const joined = snapshot.players[rival] != null;

  // The doorbell when the empty card fills; arriving to a room the rival is already in is silent.
  const wasJoined = useRef(joined);

  useEffect(() => {
    if (joined && !wasJoined.current) {
      playSound("rivalJoined");
    }

    wasJoined.current = joined;
  }, [joined]);

  return (
    <div className={n.screen}>
      <header className={n.bar}>
        <div className={n.barLead}>
          <Link
            href="/"
            className={n.back}
            aria-label={t("nav.backAria")}
            onClick={onLeave}
          >
            &lt;<span className={n.backLabel}> {t("nav.back")}</span>
          </Link>
        </div>
        <h1 className={`${n.areaTitle} ${n.areaVersus}`}>{t("nav.versus")}</h1>
        <div className={n.barCorner}>
          <SoundButton className={n.barSound} />
        </div>
      </header>

      <main className={v.room}>
        <FaceOff snapshot={snapshot} seat={seat} onLeave={onLeave} />

        {joined ? (
          <span className={v.getReady} role="status">
            {t("versus.getReady")}
          </span>
        ) : snapshot.open ? (
          <SearchingRow onCancel={onLeave} />
        ) : (
          <RoomCodeRow code={snapshot.code} />
        )}

        <RoomSettingsLine
          settings={snapshot}
          pack={pack}
          content={content}
          onChange={
            !snapshot.open &&
            mayChangeSettings({ seat, joined, won: false, left: snapshot.left })
              ? onChange
              : undefined
          }
        />
      </main>
    </div>
  );
}
