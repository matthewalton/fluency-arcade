import Link from "next/link";

import { strings } from "@/i18n/strings";

import { buttonClass } from "./ui/Button";

import styles from "./game.module.css";
import v from "./versus.module.css";

/** Back to the hub; `onLeave` gives up the seat first (leaving before a match is won loses it). */
export function MenuLink({
  label = strings.menu,
  onLeave,
}: {
  label?: string;
  onLeave?: () => void;
}) {
  return (
    <Link
      href="/"
      className={buttonClass(`${styles.modeButton} ${v.menuLink}`)}
      aria-label={strings.menuAria}
      onClick={onLeave}
    >
      &lt; {label}
    </Link>
  );
}
