"use client";

import { useStrings } from "@/i18n/StringsProvider";
import { getPackShell } from "@/packs";

import { useChosenPackId } from "../features/language/ChosenPack";
import { ErrorMessage } from "./ErrorMessage";
import { PackFonts } from "./PackFonts";
import { packVars } from "./packVars";

import styles from "../features/duel/game.module.css";

/**
 * The 404 page, laid out like a versus room that can't be opened, in the
 * chosen pack's font. It needs no pack, so it is its own fallback too.
 */
export function NotFoundScreen() {
  const strings = useStrings();

  const id = useChosenPackId();
  const pack = id == null ? null : getPackShell(id);

  return (
    <div className={styles.page} style={pack ? packVars(pack) : undefined}>
      {pack && <PackFonts pack={pack} />}
      <ErrorMessage
        title={strings.notFound.title}
        body={strings.notFound.body}
      />
    </div>
  );
}
