import { useTranslations } from "next-intl";

import type { AttackKind } from "./arenaAttacks";
import { AttackIcon } from "./AttackIcon";

import a from "./arena.module.css";

/** A crack in the board's frame, on a 14x14 grid. */
const CRACK =
  "M0 0h3v1h-3zM0 1h1v3h-1zM3 1h1v2h-1zM4 3h2v1h-2zM6 4h1v2h-1zM7 6h2v1h-2zM1 4h1v2h-1zM2 6h2v1h-2zM4 7h1v2h-1z";

/**
 * The band over a challenge an attack landed on (#515, board ArALandedDesk):
 * red, at the top, naming the attacks and what they did. It goes in the
 * screen's landed status region, which stays mounted so the band is read out.
 */
export function ArenaLandedBand({
  attacks,
}: {
  attacks: readonly AttackKind[];
}) {
  const t = useTranslations();
  const line =
    attacks.length > 1
      ? t("arena.landed.both")
      : t(`arena.landed.${attacks[0] ?? "rush"}`);

  return (
    <div className={a.landedBand}>
      {attacks.map((kind) => (
        <AttackIcon key={kind} kind={kind} className={a.landedIcon} />
      ))}
      <span className={a.landedLabel}>
        {attacks.map((kind) => t(`arena.attacks.${kind}`)).join(" + ")}
      </span>
      <span className={a.landedLine}>{line}</span>
    </div>
  );
}

/** The cracks in the board's red frame while an attack's challenge is on. */
export function ArenaCracks() {
  return (
    <>
      {[a.crackTop, a.crackBottom].map((place) => (
        <svg
          key={place}
          className={`${a.crack} ${place}`}
          viewBox="0 0 14 14"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          <path fill="currentColor" d={CRACK} />
        </svg>
      ))}
    </>
  );
}
