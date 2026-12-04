"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

import { RULES } from "@/config/game";
import { playSound } from "@/features/sound/sound";
import {
  mayChangeSettings,
  otherSeat,
  type RoomSnapshot,
  type Seat,
} from "@/features/versus/versus";
import type { RoomChoice } from "@/features/versus/versusRounds";
import type { Strings } from "@/i18n/en";
import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";
import type { LanguagePack, PackShell } from "@/packs/types";

import { HeartRow } from "../../components/ui/PixelHeart";
import { SoundButton } from "../sound/SoundButton";
import { RoomCodeRow } from "./RoomCodeRow";
import { RoomSettingsLine } from "./RoomSettings";
import { SearchingRow } from "./SearchingRow";
import { seatName } from "./seatName";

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
  const strings = useStrings();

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
            aria-label={strings.nav.backAria}
            onClick={onLeave}
          >
            &lt;<span className={n.backLabel}> {strings.nav.back}</span>
          </Link>
        </div>
        <h1 className={`${n.areaTitle} ${n.areaVersus}`}>
          {strings.nav.versus}
        </h1>
        <div className={n.barCorner}>
          <SoundButton className={n.barSound} />
        </div>
      </header>

      <main className={v.room}>
        <FaceOff snapshot={snapshot} seat={seat} />

        {joined ? (
          <span className={v.getReady} role="status">
            {strings.versus.getReady}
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

const seatNumber = (s: Seat, strings: Strings) =>
  fill(strings.versus.player, { n: s === "p1" ? 1 : 2 });

/** The two player cards: you, and the rival's once they join (an empty, blinking card until then). */
function FaceOff({ snapshot, seat }: { snapshot: RoomSnapshot; seat: Seat }) {
  const strings = useStrings();

  const rival = otherSeat(seat);
  const joined = snapshot.players[rival] != null;

  return (
    <div className={v.faceOff}>
      <section
        className={`${v.card} ${v.cardYou}`}
        aria-label={seatNumber(seat, strings)}
      >
        <span className={v.cardSeat}>{seatNumber(seat, strings)}</span>
        <span className={v.cardName}>{strings.you}</span>
        <Hearts
          n={RULES.startHearts}
          color="var(--player)"
          label={fill(strings.heartsAria, {
            who: strings.you,
            n: RULES.startHearts,
            max: RULES.startHearts,
          })}
        />
        <span className={v.cardState}>{strings.versus.ready}</span>
      </section>

      <span className={v.vs} aria-hidden="true">
        {strings.versus.vs}
      </span>

      {joined ? (
        <section
          className={`${v.card} ${v.cardRival}`}
          aria-label={seatNumber(rival, strings)}
        >
          <span className={v.cardSeat}>{seatNumber(rival, strings)}</span>
          <span className={v.cardName}>
            {seatName(snapshot, rival, strings)}
          </span>
          <Hearts
            n={RULES.startHearts}
            color="var(--rival)"
            label={fill(strings.heartsAria, {
              who: seatName(snapshot, rival, strings),
              n: RULES.startHearts,
              max: RULES.startHearts,
            })}
          />
          <span className={v.cardState}>{strings.versus.joined}</span>
        </section>
      ) : (
        <section
          className={`${v.card} ${v.cardEmpty}`}
          aria-label={seatNumber(rival, strings)}
        >
          <span className={v.cardSeat}>{seatNumber(rival, strings)}</span>
          <span className={`${v.cardName} ${v.blink}`}>
            {strings.versus.waiting}
          </span>
          <span className={v.emptyHearts}>
            <Hearts
              n={0}
              color="var(--rival)"
              label={strings.versus.emptySlot}
            />
          </span>
          <span className={v.cardNote}>
            {snapshot.open
              ? strings.versus.findingBody
              : strings.versus.waitingBody}
          </span>
        </section>
      )}
    </div>
  );
}
