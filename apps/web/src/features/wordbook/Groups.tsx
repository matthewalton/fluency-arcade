import {
  type Label,
  LABELS,
} from "@fluency-arcade/core/features/wordbook/itemLabel";
import type {
  GroupedEntry,
  WordbookGroups,
} from "@fluency-arcade/core/features/wordbook/wordbook";
import { useTranslations } from "next-intl";
import { useId, useRef } from "react";

import type { ShownGroup } from "@/features/wordbook/shownGroups";
import { useArrowFocus } from "@/lib/useArrowFocus";

import { GroupHead, LABEL_CLASS } from "./GroupHead";
import { Row } from "./Row";
import { useBook } from "./useBook";
import type { WordbookNav } from "./useWordbookNav";
import { WordbookLink } from "./WordbookLink";

import w from "./wordbook.module.css";

/**
 * The list (board Wb52List): one group per label, DUE, LEARNING, NEW then
 * SOLID, each hiding while it has no rows (no matches, while filtered).
 */
export function Groups({
  book,
  groups,
  nav,
}: {
  book: WordbookGroups;
  groups: Record<Label, ShownGroup<GroupedEntry>>;
  nav: WordbookNav;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();

  // ↑ ↓ move between the rows' buttons (an open row's details are skipped).
  useArrowFocus(ref, `.${w.head}`);

  return (
    <div
      ref={ref}
      className={`${w.groups} ${nav.loading ? w.busy : ""}`}
      aria-busy={nav.loading}
    >
      {LABELS.map((label) =>
        (groups[label].matched ?? groups[label].total) > 0 ? (
          <Group
            key={label}
            id={`${id}-${label}`}
            label={label}
            group={groups[label]}
            at={book.at}
            nav={nav}
          />
        ) : null,
      )}
    </div>
  );
}

/**
 * One label's group: its header, which folds it (a native `<details>`, open
 * at first), its rows, and SHOW 20 MORE while it has more.
 */
function Group({
  id,
  label,
  group,
  at,
  nav,
}: {
  id: string;
  label: Label;
  group: ShownGroup<GroupedEntry>;
  /** When the labels were worked out, for the WHY line. */
  at: Date;
  nav: WordbookNav;
}) {
  const t = useTranslations();
  const { pack } = useBook();
  const count =
    group.matched === null
      ? group.total
      : t("wordbook.filteredCount", { n: group.matched, total: group.total });

  return (
    <details className={w.group} open>
      <summary className={`${w.groupHead} ${LABEL_CLASS[label]}`}>
        <GroupHead
          label={label}
          name={t(`wordbook.labels.${label}`)}
          line={t(`wordbook.labelLines.${label}`)}
          count={count}
        />
      </summary>
      <ol className={w.list}>
        {group.rows.map((e) => (
          <Row
            key={e.itemId}
            id={`${id}-${e.itemId}`}
            pack={pack}
            entry={e}
            at={at}
            game={nav.asked.filters.game}
            open={nav.open === e.itemId}
            onToggle={() => {
              nav.toggle(e.itemId);
            }}
          />
        ))}
      </ol>
      {group.more > 0 && (
        <div className={w.more}>
          <WordbookLink
            href={nav.moreHref(label)}
            className={w.moreLink}
            onClick={(e) => {
              nav.onMore(e, label);
            }}
          >
            {t("wordbook.showMore", { n: group.more })}
          </WordbookLink>
        </div>
      )}
    </details>
  );
}
