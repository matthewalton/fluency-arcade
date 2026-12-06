import { useTranslations } from "next-intl";
import { useId } from "react";

import { BOTS } from "@/config/game";
import type { VersusRecord } from "@/features/versus/versusRecord";

import { BotFace } from "../bot/BotFace";
import { RecordTotals } from "./RecordTotals";

import r from "./versusRecord.module.css";

/**
 * The record dialog's VS BOTS section (#451): the bot games' totals and
 * won-lost against each bot played, with its face.
 */
export function VsBotsSection({ bots }: { bots: VersusRecord["bots"] }) {
  const t = useTranslations();

  const headingId = useId();

  return (
    <section className={r.section} aria-labelledby={headingId}>
      <h3 id={headingId} className={r.heading}>
        {t("versusRecord.vsBots")}
      </h3>
      {bots.played === 0 ? (
        <p className={r.sentence}>{t("versusRecord.vsBotsNone")}</p>
      ) : (
        <>
          <RecordTotals record={bots} />
          <ol className={r.rows}>
            {bots.perBot.map((b) => (
              <li key={b.bot} className={r.row}>
                <BotFace bot={b.bot} expression="idle" className={r.botFace} />
                <span className={r.name}>{BOTS[b.bot].name}</span>
                <span className={r.wonLost}>
                  {t("versusRecord.wonLost", { won: b.won, lost: b.lost })}
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
