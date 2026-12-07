import { ARENA } from "@fluency-arcade/core/config/game";
import { useTranslations } from "next-intl";

import { ChargeBolt } from "./AttackIcon";

import a from "./arena.module.css";

/**
 * A charge meter (#515, board ArASentDesk): a bolt and one cell per charge
 * an attack needs. In the HUD it reads CHARGE on a desktop; on the rival
 * strip its cells stand in a column. `sending` lights every cell and blinks
 * them as the attack goes.
 */
export function ArenaCharge({
  charge,
  label,
  onStrip,
  sending,
}: {
  charge: number;
  label: string;
  onStrip: boolean;
  sending: boolean;
}) {
  const t = useTranslations();
  const max = ARENA.chargePerAttack;
  const lit = sending ? max : charge;

  return (
    <div
      role="meter"
      aria-label={t("arena.chargeAria", { who: label, n: lit, max })}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={lit}
      className={onStrip ? a.stripCharge : a.charge}
    >
      {!onStrip && <span className={a.chargeLabel}>{t("arena.charge")}</span>}
      <ChargeBolt className={a.chargeBolt} />
      <span className={`${a.chargeCells} ${sending ? a.chargeSending : ""}`}>
        {Array.from({ length: max }, (_, i) => (
          // Fixed count while shown: index keys are stable here.
          <span
            key={i}
            className={`${a.chargeCell} ${i < lit ? a.chargeCellLit : ""}`}
          />
        ))}
      </span>
    </div>
  );
}
