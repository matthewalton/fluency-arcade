import Link from "next/link";

import { useStrings } from "@/i18n/StringsProvider";

import { ErrorStik } from "../features/coach/Stik.tsx";
import { SoundButton } from "../features/sound/SoundButton";
import { MenuLink } from "./MenuLink";
import { buttonClass } from "./ui/Button";

import styles from "../features/duel/game.module.css";
import v from "../features/versus/versus.module.css";

/**
 * A page that can't be shown (a versus room that can't be opened, a 404):
 * the bar with MENU and `name`, then Stik dizzy above the message and BACK
 * TO MENU (design round 32, spot 3A).
 */
export function ErrorMessage({
  name,
  title,
  body,
}: {
  name?: string;
  title: string;
  body: string;
}) {
  const strings = useStrings();

  return (
    <main className={v.wait}>
      <div className={styles.modeBar}>
        <MenuLink />
        <span className={styles.duelName}>{name}</span>
        <SoundButton className={styles.modeSound} />
      </div>
      <div className={v.message} role="alert">
        <ErrorStik />
        <h1 className={v.messageTitle}>{title}</h1>
        <p className={v.messageBody}>{body}</p>
        <Link href="/" className={buttonClass(styles.goldButton, "primary")}>
          {strings.versus.backToMenu}
        </Link>
      </div>
    </main>
  );
}
