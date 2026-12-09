import Link from "next/link";
import { useTranslations } from "next-intl";

import { ChevronIcon } from "./icons/ChevronIcon";
import { buttonClass } from "./ui/Button";

import styles from "../features/duel/game.module.css";
import v from "../features/versus/versus.module.css";

/** Back to the hub; `onLeave` gives up the seat first (leaving before a match is won loses it). */
export function MenuLink({
  onLeave,
  href = "/",
  label,
}: {
  onLeave?: () => void;
  /** Where BACK goes: the hub, unless the screen came from another page. */
  href?: string;
  /** What screen readers hear, when BACK does more than go back (Arena mid-match loses it). */
  label?: string;
}) {
  const t = useTranslations();

  return (
    <Link
      href={href}
      className={buttonClass(`${styles.modeButton} ${v.menuLink}`)}
      aria-label={label ?? t("menuAria")}
      onClick={onLeave}
    >
      <ChevronIcon className={styles.backChevron} />
      {t("nav.back")}
    </Link>
  );
}
