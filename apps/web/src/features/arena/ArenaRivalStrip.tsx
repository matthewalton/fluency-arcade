import { RULES } from "@fluency-arcade/core/config/game";
import { getPackShell } from "@fluency-arcade/core/packs/index";
import { useTranslations } from "next-intl";

import { PackFlag } from "../../components/PackFlag";
import { packVars } from "../../components/packVars";
import { HeartRow } from "../../components/ui/PixelHeart";
import type { ArenaPlayer } from "./arena";
import { ArenaCharge } from "./ArenaCharge";

import a from "./arena.module.css";

/**
 * The rival strip beside the board (board ArAStrikeDesk, option A · Rails):
 * the rival's pack flag, name, native language name, hearts, rating and
 * charge (#515). It shakes as your attack hits it. On a phone it lies flat
 * above the board. Never the rival's prompts.
 */
export function ArenaRivalStrip({
  rival,
  name,
  hearts,
  rating,
  charge,
  hit,
}: {
  rival: ArenaPlayer;
  name: string;
  hearts: number;
  /** The rival's rating: their new one once the match is over. */
  rating: number;
  charge: number;
  /** Your attack is on its way to the rival. */
  hit: boolean;
}) {
  const t = useTranslations();
  const pack = getPackShell(rival.packId);
  const { target } = pack.meta;

  return (
    <aside
      className={`${a.strip} ${hit ? a.stripHit : ""}`}
      aria-label={t("arena.rivalLabel", { name, pack: target.name })}
    >
      <PackFlag pack={pack} className={a.stripFlag} />
      <span className={a.stripText}>
        <span className={a.stripName} title={name}>
          {name}
        </span>
        <span
          className={a.stripPack}
          lang={target.code}
          dir={target.dir}
          style={packVars(pack)}
        >
          {target.nativeName}
        </span>
      </span>
      <span className={a.stripHearts}>
        <HeartRow
          count={hearts}
          max={RULES.startHearts}
          color="var(--rival)"
          breakingIndex={null}
          fxKey={0}
          label={t("heartsAria", {
            who: name,
            n: hearts,
            max: RULES.startHearts,
          })}
        />
      </span>
      <span className={a.stripRating}>{rating}</span>
      <ArenaCharge
        charge={charge}
        label={t("arena.rivalCharge", { rival: name })}
        onStrip
        sending={false}
      />
    </aside>
  );
}
