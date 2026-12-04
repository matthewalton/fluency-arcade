import Link from "next/link";

import { useStrings } from "@/i18n/StringsProvider";

import { buttonClass } from "./ui/Button";

import styles from "../features/duel/game.module.css";
import v from "../features/versus/versus.module.css";

/** Back to the hub; `onLeave` gives up the seat first (leaving before a match is won loses it). */
export function MenuLink({
  label,
  onLeave,
}: {
  label?: string;
  onLeave?: () => void;
}) {
  const strings = useStrings();

  return (
    <Link
      href="/"
      className={buttonClass(`${styles.modeButton} ${v.menuLink}`)}
      aria-label={strings.menuAria}
      onClick={onLeave}
    >
      &lt; {label ?? strings.menu}
    </Link>
  );
}
