import { ARENA } from "@fluency-arcade/core/config/game";
import { useTranslations } from "next-intl";

import type { QueueSlot } from "./arenaAttackShow";
import { AttackIcon } from "./AttackIcon";

import a from "./arena.module.css";

/** One slot per second an attack waits: the top one lands next. */
const SECONDS = Array.from({ length: ARENA.queueMs / 1000 }, (_, i) => i + 1);

/**
 * The incoming queue bar beside your challenge (#515, boards ArAQueueDesk
 * and ArACancelDesk): each attack the rival sent sits in the slot of its
 * seconds left, red while any wait; one your right answer cancelled is
 * knocked off its slot.
 */
export function ArenaQueue({ slots }: { slots: readonly QueueSlot[] }) {
  const t = useTranslations();
  const attack = (s: QueueSlot) => t(`arena.attacks.${s.kind}`);
  const label =
    slots.length > 0
      ? t("arena.queueAria", {
          list: slots
            .map((s) =>
              s.knocked
                ? t("arena.queueBlocked", { attack: attack(s) })
                : t("arena.queueItem", { attack: attack(s), n: s.seconds }),
            )
            .join(", "),
        })
      : t("arena.queueEmpty");

  return (
    <div
      role="img"
      aria-label={label}
      className={`${a.queue} ${slots.some((s) => !s.knocked) ? a.queueOn : ""}`}
    >
      {SECONDS.map((n) => {
        const slot =
          slots.find((s) => s.seconds === n && !s.knocked) ??
          slots.find((s) => s.seconds === n);

        return (
          <div key={n} className={a.queueSlot}>
            {slot && (
              <>
                <span
                  key={slot.id}
                  className={`${a.queueTile} ${slot.knocked ? a.queueKnocked : ""}`}
                >
                  <AttackIcon kind={slot.kind} className={a.queueIcon} />
                </span>
                {!slot.knocked && (
                  <span className={a.queueSeconds}>
                    {t("arena.queueSeconds", { n })}
                  </span>
                )}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
