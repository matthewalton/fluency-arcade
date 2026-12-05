import { getTranslations } from "next-intl/server";

import { DIFFICULTIES, WORDBOOK } from "@/config/game";
import {
  GAMES,
  RUNS,
  WHENS,
  WORDBOOK_TABS,
  type WordbookTab,
} from "@/features/wordbook/wordbookFilter";
import { getShellTranslations } from "@/i18n/shellTranslations";
import type { Translator } from "@/i18n/translator";

import { CoachBubble } from "../coach/CoachBubble";
import { gameName, runName, whenName } from "./filterNames";
import { chevron, deckIcon, funnel } from "./WordbookIcons";

import u from "../../components/ui/ui.module.css";
import c from "../coach/coach.module.css";
import styles from "../duel/game.module.css";
import w from "./wordbook.module.css";

/** Rows in the skeleton: a full page, as most Wordbooks have. */
const ROWS = 20;

/** Bar widths in `ch`, cycled so the rows don't look ruled: target, meaning, stat. */
const BARS = [
  [4, 9, 3],
  [6, 6, 4],
  [3, 11, 3],
  [5, 7, 4],
] as const;

/** A filter group's label over its toggles, the first one on, as the plain list has it. */
function SkeletonGroup({
  label,
  cols,
  options,
}: {
  label: string;
  cols: 2 | 3;
  options: readonly string[];
}) {
  return (
    <div className={w.field}>
      <span className={w.fieldLabel}>{label.toUpperCase()}</span>
      <div
        className={`${u.toggleGroup} ${w.toggleGrid} ${w[`cols${String(cols)}`]}`}
      >
        {options.map((o, i) => (
          <span
            key={o}
            className={u.toggleItem}
            data-state={i === 0 ? "on" : "off"}
          >
            {o}
          </span>
        ))}
      </div>
    </div>
  );
}

/** The side column as a tab's plain list has it: search, ORDER and When and Run (MISSED only), Game, Difficulty and (on a phone) FILTER. */
function SkeletonTools({ t, tab }: { t: Translator; tab: WordbookTab }) {
  const missed = tab === "missed";

  return (
    <div className={w.side}>
      <span data-focus-field>
        <input type="search" className={w.search} tabIndex={-1} readOnly />
      </span>
      <div className={w.sideFields}>
        {missed && (
          <span className={w.order}>
            <span className={w.orderLabel}>{t("wordbook.order")}</span>
            <select className={w.orderSelect} tabIndex={-1}>
              <option>{t("wordbook.newest")}</option>
            </select>
          </span>
        )}
        <SkeletonGroup
          label={t("wordbook.gameFilter")}
          cols={2}
          options={GAMES.map((g) => gameName(g, t))}
        />
        <SkeletonGroup
          label={t("wordbook.difficultyFilter")}
          cols={2}
          options={[
            t("wordbook.filterAll"),
            ...DIFFICULTIES.map((d) => t(`difficulty.names.${d}`)),
          ]}
        />
        {missed && (
          <>
            <SkeletonGroup
              label={t("wordbook.whenFilter")}
              cols={3}
              options={WHENS.map((v) => whenName(v, t))}
            />
            <SkeletonGroup
              label={t("wordbook.runFilter")}
              cols={3}
              options={RUNS.map((v) => runName(v, t))}
            />
          </>
        )}
      </div>
      <span className={`${u.button} ${w.filterOpen}`}>
        {funnel}
        {t("wordbook.filterButton")}
      </span>
    </div>
  );
}

/** A row's shape: bars where its words and stat go, at a real row's height. */
function SkeletonRow({ bars }: { bars: (typeof BARS)[number] }) {
  const [target, base, stat] = bars;

  return (
    <li className={w.row}>
      <span className={`${u.button} ${w.head}`}>
        <span className={w.words}>
          <span
            className={`${w.bar} ${w.barTarget}`}
            style={{ width: `${String(target)}ch` }}
          />
          <span
            className={`${w.bar} ${w.barBase}`}
            style={{ width: `${String(base)}ch` }}
          />
        </span>
        <span className={w.meta}>
          <span
            className={`${w.bar} ${w.barMain}`}
            style={{ width: `${String(stat)}ch` }}
          />
          <span className={`${w.bar} ${w.barSub}`} />
        </span>
        {chevron}
      </span>
    </li>
  );
}

/**
 * The Wordbook while its page loads (boards LayoutSetWordbook*): Stik's
 * dots, the tabs, the tab's tools and line and a page of row shapes, in the
 * real classes so the Book replaces it without anything moving. Inert:
 * nothing in it can be focused or pressed, and screen readers hear only
 * LOADING. `tab` is the tab the URL names, lit as the Book lights it; the
 * static shell can't read the URL, so it shows MISSED's tools with neither
 * lit. `shell` is the page's static shell: it brings its own `<main>`, and
 * its words hold their place unseen until the interface language is known,
 * as the top bar's do. Without it, it fills the Wordbook's `<main>` once the
 * pack is read.
 */
export async function BookSkeleton({
  shell = false,
  tab,
}: {
  shell?: boolean;
  tab?: WordbookTab;
}) {
  const t = shell ? await getShellTranslations() : await getTranslations();
  const shown = tab ?? "missed";

  const skeleton = (
    <>
      <p className={styles.srOnly} role="status">
        {t("wordbook.loading")}
      </p>
      <div className={`${w.skeleton} ${shell ? w.shellWords : ""}`} inert>
        <CoachBubble line={null} className={`${c.week} ${c.strip}`} />
        <div className={w.book}>
          <div className={`${u.tabList} ${w.tabs}`}>
            {WORDBOOK_TABS.map((each) => (
              <span
                key={each}
                className={`${u.tab} ${w.tab}`}
                data-state={each === tab ? "active" : "inactive"}
              >
                {each === "missed" ? t("wordbook.missed") : t("wordbook.best")}
                <span className={`${w.bar} ${w.barCount}`} />
              </span>
            ))}
          </div>
          <div className={w.panel}>
            <div className={w.page}>
              <SkeletonTools t={t} tab={shown} />
              <div className={w.main}>
                <div className={w.listHead}>
                  {shown === "best" && (
                    <p className={w.intro}>
                      {t("wordbook.bestIntro", { n: WORDBOOK.bestMinAnswers })}
                    </p>
                  )}
                  <span className={w.export} aria-disabled="true">
                    {deckIcon}
                  </span>
                </div>
                <ol className={w.list}>
                  {Array.from({ length: ROWS }, (_, i) => (
                    <SkeletonRow key={i} bars={BARS[i % BARS.length]} />
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );

  return shell ? <main className={w.body}>{skeleton}</main> : skeleton;
}
