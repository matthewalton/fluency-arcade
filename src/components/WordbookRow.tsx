import Link from "next/link";

import { fill, strings } from "@/i18n/strings";

import { BookIcon } from "./BookIcon";
import { MenuItem } from "./ui/Menu";

import a from "./account.module.css";

/** The account menu's Wordbook row, with the missed count when there is one. */
export function WordbookRow({
  missed,
  href,
}: {
  /** The missed count, read with the page. */
  missed: number | null;
  /** Where the row leads (`useWordbookHref`). */
  href: string;
}) {
  // The row shows the missed count as a bare number; its label says what it counts.
  const wordbookAria = !missed
    ? undefined
    : missed === 1
      ? strings.wordbook.missedRowAriaOne
      : fill(strings.wordbook.missedRowAria, { n: missed });

  return (
    <MenuItem asChild>
      <Link href={href} className={a.menuRow} aria-label={wordbookAria}>
        <BookIcon className={a.wordbookIcon} />
        <span className={a.menuRowName}>{strings.wordbook.title}</span>
        {missed ? <span className={a.menuWordbookCount}>{missed}</span> : null}
        <span aria-hidden="true">&gt;</span>
      </Link>
    </MenuItem>
  );
}
