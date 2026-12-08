"use client";

import { RULES } from "@fluency-arcade/core/config/game";
import { seatName } from "@fluency-arcade/core/features/versus/seatName";
import {
  mayChangeSettings,
  otherSeat,
  type RoomSnapshot,
  type Seat,
} from "@fluency-arcade/core/features/versus/versus";
import type { RoomChoice } from "@fluency-arcade/core/features/versus/versusRounds";
import type { LanguagePack, PackShell } from "@fluency-arcade/core/packs/types";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";

import { playSound } from "@/features/sound/sound";
import type { Translator } from "@/i18n/translator";

import { HeartRow } from "../../components/ui/PixelHeart";
import { SoundButton } from "../sound/SoundButton";
import { RoomCodeRow } from "./RoomCodeRow";
import { RoomSettingsLine } from "./RoomSettings";
import { SearchingRow } from "./SearchingRow";

import n from "../../components/nav.module.css";
import v from "./versus.module.css";

function Hearts({
  n,
  color,
  label,
}: {
  n: number;
  color: string;
  label: string;
}) {
  return (
    <HeartRow
      count={n}
      max={RULES.startHearts}
      color={color}
      breakingIndex={null}
      fxKey={0}
      label={label}
    />
  );
}

/**
 * The waiting room: two player cards face off; the code and its link wait
 * under them until the friend joins (in an open room, FINDING AN OPPONENT…
 * and CANCEL instead), over the room's settings, which PLAYER 1 may CHANGE
 * until then (not while searching: that would change who matches whom).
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
        <FaceOff snapshot={snapshot} seat={seat} />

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

const seatNumber = (s: Seat, t: Translator) =>
  t("versus.player", { n: s === "p1" ? 1 : 2 });

/** The two player cards: you, and the rival's once they join (an empty, blinking card until then). */
function FaceOff({ snapshot, seat }: { snapshot: RoomSnapshot; seat: Seat }) {
  const t = useTranslations();

  const rival = otherSeat(seat);
  const joined = snapshot.players[rival] != null;

  return (
    <div className={v.faceOff}>
      <section
        className={`${v.card} ${v.cardYou}`}
        aria-label={seatNumber(seat, t)}
      >
        <span className={v.cardSeat}>{seatNumber(seat, t)}</span>
        <span className={v.cardName}>{t("you")}</span>
        <Hearts
          n={RULES.startHearts}
          color="var(--player)"
          label={t("heartsAria", {
            who: t("you"),
            n: RULES.startHearts,
            max: RULES.startHearts,
          })}
        />
        <span className={v.cardState}>{t("versus.ready")}</span>
      </section>

      <span className={v.vs} aria-hidden="true">
        {t("versus.vs")}
      </span>

      {joined ? (
        <section
          className={`${v.card} ${v.cardRival}`}
          aria-label={seatNumber(rival, t)}
        >
          <span className={v.cardSeat}>{seatNumber(rival, t)}</span>
          <span className={v.cardName}>{seatName(snapshot, rival, t)}</span>
          <Hearts
            n={RULES.startHearts}
            color="var(--rival)"
            label={t("heartsAria", {
              who: seatName(snapshot, rival, t),
              n: RULES.startHearts,
              max: RULES.startHearts,
            })}
          />
          <span className={v.cardState}>{t("versus.joined")}</span>
        </section>
      ) : (
        <section
          className={`${v.card} ${v.cardEmpty}`}
          aria-label={seatNumber(rival, t)}
        >
          <span className={v.cardSeat}>{seatNumber(rival, t)}</span>
          <span className={`${v.cardName} ${v.blink}`}>
            {t("versus.waiting")}
          </span>
          <span className={v.emptyHearts}>
            <Hearts n={0} color="var(--rival)" label={t("versus.emptySlot")} />
          </span>
          <span className={v.cardNote}>
            {snapshot.open ? t("versus.findingBody") : t("versus.waitingBody")}
          </span>
        </section>
      )}
    </div>
  );
}
