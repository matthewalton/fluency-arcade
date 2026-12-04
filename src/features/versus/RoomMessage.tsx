import { useStrings } from "@/i18n/StringsProvider";

import { ErrorMessage } from "../../components/ErrorMessage";
import { MenuLink } from "../../components/MenuLink";
import { SoundButton } from "../sound/SoundButton";

import styles from "../duel/game.module.css";
import v from "./versus.module.css";

/** A room that can't be opened, or is still loading. */
export function RoomMessage({
  title,
  body,
  quiet,
}: {
  title: string;
  body?: string;
  quiet?: boolean;
}) {
  const strings = useStrings();

  if (!quiet) {
    return (
      <ErrorMessage
        name={strings.versus.title}
        title={title}
        body={body ?? strings.versus.errorBody}
      />
    );
  }

  return (
    <main className={v.wait}>
      <div className={styles.modeBar}>
        <MenuLink />
        <span className={styles.duelName}>{strings.versus.title}</span>
        <SoundButton className={styles.modeSound} />
      </div>
      <div className={v.message} role="status">
        <h1 className={v.messageQuiet}>{title}</h1>
      </div>
    </main>
  );
}
