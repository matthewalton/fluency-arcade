import Link from "next/link";

import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";

import { BookIcon } from "../../components/icons/BookIcon";
import { MenuItem } from "../../components/ui/Menu";

import a from "../account/account.module.css";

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
  const strings = useStrings();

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
