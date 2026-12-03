"use client";

import { strings } from "@/i18n/strings";
import { useChosenPack } from "@/lib/packChoice";

import { ErrorMessage } from "./ErrorMessage";
import { PackFonts } from "./PackFonts";
import { packVars } from "./packVars";

import styles from "./game.module.css";

/** The 404 page, laid out like a versus room that can't be opened, in the chosen pack's colours. */
export function NotFoundScreen() {
  const pack = useChosenPack();

  return (
    <div className={styles.page} style={packVars(pack)}>
      <PackFonts pack={pack} />
      <ErrorMessage
        title={strings.notFound.title}
        body={strings.notFound.body}
      />
    </div>
  );
}
