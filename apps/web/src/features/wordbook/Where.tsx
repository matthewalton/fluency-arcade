import type {
  Where as WhereLines,
  WhereLine,
} from "@fluency-arcade/core/features/wordbook/whereLines";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";

import { Meter } from "./Meter";
import { gameWayText } from "./wayText";

import w from "./wordbook.module.css";

const wayKey = (l: WhereLine) => `${l.minigame}:${l.direction ?? ""}`;

/**
 * An opened row's WHERE: right answers out of all in every game and direction
 * the item was answered in, most answers first, whatever the Game filter,
 * then the weak spot if it has one.
 */
export function Where({
  pack,
  where,
}: {
  pack: LanguagePack;
  where: WhereLines;
}) {
  const t = useTranslations();
  const weak = where.weak && wayKey(where.weak);

  if (where.lines.length === 0) {
    return null;
  }

  return (
    <section className={w.section}>
      <h3 className={w.sectionLabel}>{t("wordbook.where")}</h3>
      <ul className={w.kinds}>
        {where.lines.map((l) => (
          <li
            key={wayKey(l)}
            className={wayKey(l) === weak ? `${w.kind} ${w.weakLine}` : w.kind}
          >
            <span className={w.kindName}>{gameWayText(t, pack, l)}</span>
            <Meter right={l.right} total={l.total} />
            <span className={w.kindCount}>
              {t("wordbook.whereRight", { right: l.right, total: l.total })}
            </span>
          </li>
        ))}
      </ul>
      {where.weak && (
        <p className={w.weakSpot}>
          {t("wordbook.weakSpot", { way: gameWayText(t, pack, where.weak) })}
        </p>
      )}
    </section>
  );
}
