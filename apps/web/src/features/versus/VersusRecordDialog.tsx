"use client";

import { VERSUS_RATING } from "@fluency-arcade/core/config/game";
import type {
  RecentMatch,
  VersusRecord,
} from "@fluency-arcade/core/features/versus/versusRecord";
import { modeName } from "@fluency-arcade/core/game/modeName";
import { dateText } from "@fluency-arcade/core/lib/dayText";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useState } from "react";

import { useChosenPackId } from "@/features/language/ChosenPack";
import type { Translator } from "@/i18n/translator";
import { loadVersusRecord } from "@/server/reads";

import { HEART_PATH } from "../../components/pixelHeart";
import { Dialog } from "../../components/ui/Dialog";

import styles from "../duel/game.module.css";
import r from "./versusRecord.module.css";

type Load =
  | { status: "loading" }
  | { status: "failed" }
  | { status: "ready"; record: VersusRecord };

const nameText = (name: string | null, t: Translator) =>
  (name ?? t("versus.guest")).toUpperCase();

/**
 * The account's versus record, opened from the Versus area: totals,
 * head-to-head against rival accounts and recent matches, read from the
 * server each time it opens.
 */
export function VersusRecordDialog({ onClose }: { onClose: () => void }) {
  const t = useTranslations();
  const packId = useChosenPackId();

  const [load, setLoad] = useState<Load>({ status: "loading" });

  useEffect(() => {
    let live = true;
    const load = async () => {
      let record: VersusRecord | null;

      try {
        record = await loadVersusRecord(packId);
      } catch {
        if (live) {
          setLoad({ status: "failed" });
        }

        return;
      }

      // Null is a guest, who can't open this menu; show it as no matches.
      if (live) {
        setLoad({ status: "ready", record: record ?? emptyRecord });
      }
    };

    void load();

    return () => {
      live = false;
    };
  }, [packId]);

  return (
    <Dialog
      title={t("versusRecord.title")}
      closeLabel={t("title.close")}
      onClose={onClose}
      className={r.dialog}
    >
      {load.status === "loading" && (
        <p className={r.status}>{t("versusRecord.loading")}</p>
      )}
      {load.status === "failed" && (
        <p className={r.sentence} role="alert">
          {t("versusRecord.failed")}
        </p>
      )}
      {load.status === "ready" &&
        (load.record.played === 0 ? (
          <p className={r.sentence}>{t("versusRecord.empty")}</p>
        ) : (
          <Record record={load.record} />
        ))}
    </Dialog>
  );
}

const emptyRecord: VersusRecord = {
  played: 0,
  won: 0,
  lost: 0,
  drawn: 0,
  winRate: null,
  headToHead: [],
  recent: [],
  rating: VERSUS_RATING.start,
};

function Record({ record }: { record: VersusRecord }) {
  const t = useTranslations();

  const headToHeadId = useId();
  const recentId = useId();
  const totals = [
    { label: t("versusRecord.played"), value: String(record.played) },
    { label: t("versusRecord.won"), value: String(record.won) },
    { label: t("versusRecord.lost"), value: String(record.lost) },
    ...(record.drawn > 0
      ? [{ label: t("versusRecord.drawn"), value: String(record.drawn) }]
      : []),
    ...(record.winRate == null
      ? []
      : [
          {
            label: t("versusRecord.winRate"),
            value: t("versusRecord.percent", { n: record.winRate }),
          },
        ]),
    { label: t("versusRecord.rating"), value: String(record.rating) },
  ];

  return (
    <>
      <dl className={r.totals}>
        {totals.map((t) => (
          <div key={t.label} className={r.total}>
            <dt className={r.totalLabel}>{t.label}</dt>
            <dd className={r.totalValue}>{t.value}</dd>
          </div>
        ))}
      </dl>

      <section className={r.section} aria-labelledby={headToHeadId}>
        <h3 id={headToHeadId} className={r.heading}>
          {t("versusRecord.headToHead")}
        </h3>
        {record.headToHead.length === 0 ? (
          <p className={r.sentence}>{t("versusRecord.headToHeadNone")}</p>
        ) : (
          <ol className={r.rows}>
            {record.headToHead.map((h, i) => (
              // Fixed while the dialog is open, so the index is a stable key.
              <li key={i} className={r.row}>
                <span className={r.name}>{nameText(h.name, t)}</span>
                <span className={r.wonLost}>
                  {t("versusRecord.wonLost", { won: h.won, lost: h.lost })}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className={r.section} aria-labelledby={recentId}>
        <h3 id={recentId} className={r.heading}>
          {t("versusRecord.recent")}
        </h3>
        <ol className={r.rows}>
          {record.recent.map((m, i) => (
            // Fixed while the dialog is open, so the index is a stable key.
            <RecentMatchRow key={i} match={m} />
          ))}
        </ol>
      </section>
    </>
  );
}

/** One recent match: result, rival, minigame, hearts left and date. */
function RecentMatchRow({ match }: { match: RecentMatch }) {
  const t = useTranslations();
  const lang = useLocale();

  return (
    <li className={r.row}>
      <span className={match.won ? r.won : match.drawn ? r.drawn : r.lost}>
        {match.won
          ? t("versusRecord.won")
          : match.drawn
            ? t("versusRecord.draw")
            : t("versusRecord.lost")}
      </span>
      <span className={r.match}>
        <span className={r.name}>{nameText(match.rival, t)}</span>
        <span className={r.detail}>
          {modeName(t, match.minigame).toUpperCase()}
          {match.reason === "left" &&
            ` · ${match.won ? t("versusRecord.rivalLeft") : t("versusRecord.youLeft")}`}
        </span>
      </span>
      <span className={r.hearts}>
        <svg
          viewBox="0 0 7 6"
          className={r.heartIcon}
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          <path fill="currentColor" d={HEART_PATH} />
        </svg>
        <span aria-hidden="true">
          {t("versusRecord.hearts", {
            mine: match.hearts,
            theirs: match.rivalHearts,
          })}
        </span>
        <span className={styles.srOnly}>
          {t("versusRecord.heartsAria", {
            mine: match.hearts,
            theirs: match.rivalHearts,
          })}
        </span>
      </span>
      <span className={r.date}>{dateText(match.endedAt, lang, t)}</span>
    </li>
  );
}
