import Link from "next/link";
import { useTranslations } from "next-intl";

import { RULES } from "@/config/game";
import {
  otherSeat,
  type RoomSnapshot,
  type Seat,
} from "@/features/versus/versus";
import type { Translator } from "@/i18n/translator";

import { buttonClass } from "../../components/ui/Button";
import { HeartRow } from "../../components/ui/PixelHeart";
import { botOfferHref } from "./botOffer";
import { seatName } from "./seatName";
import { useBotOffer } from "./useBotOffer";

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

const seatNumber = (s: Seat, t: Translator) =>
  t("versus.player", { n: s === "p1" ? 1 : 2 });

/** The two player cards: you, and the rival's once they join (an empty, blinking card until then). */
export function FaceOff({
  snapshot,
  seat,
  onLeave,
}: {
  snapshot: RoomSnapshot;
  seat: Seat;
  onLeave: () => void;
}) {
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
        <EmptyCard snapshot={snapshot} seat={rival} onLeave={onLeave} />
      )}
    </div>
  );
}

/**
 * The rival's seat before anyone joins. In an open room, PLAY A BOT shows
 * under the note (its slot kept, hidden, until then) once the search has gone on a while: it leaves the room as
 * CANCEL does, for a bot game with the room's settings.
 */
function EmptyCard({
  snapshot,
  seat,
  onLeave,
}: {
  snapshot: RoomSnapshot;
  seat: Seat;
  onLeave: () => void;
}) {
  const t = useTranslations();
  const offered = useBotOffer(snapshot.open);

  return (
    <section
      className={`${v.card} ${v.cardEmpty}`}
      aria-label={seatNumber(seat, t)}
    >
      <span className={v.cardSeat}>{seatNumber(seat, t)}</span>
      <span className={`${v.cardName} ${v.blink}`}>{t("versus.waiting")}</span>
      <span className={v.emptyHearts}>
        <Hearts n={0} color="var(--rival)" label={t("versus.emptySlot")} />
      </span>
      <span className={v.cardNote}>
        {snapshot.open ? t("versus.findingBody") : t("versus.waitingBody")}
      </span>
      {snapshot.open && (
        // Its slot is kept while hidden, so nothing moves when it shows.
        <Link
          href={botOfferHref(snapshot)}
          className={buttonClass(
            `${v.cancelButton} ${offered ? "" : v.offerHidden}`,
            "primary",
          )}
          onClick={onLeave}
        >
          {t("versus.playBot")}
        </Link>
      )}
    </section>
  );
}
