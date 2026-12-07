"use client";

import { getPackShell } from "@fluency-arcade/core/packs/index";
import { useTranslations } from "next-intl";

import { usePackContent } from "@/features/language/usePackContent";
import { useViewportHeight, viewportVars } from "@/lib/useViewportHeight";

import { packVars } from "../../components/packVars";
import { RoomMessage } from "../versus/RoomMessage";
import type { ArenaView } from "./arena";
import { ArenaDuel } from "./ArenaDuel";
import { useArenaMatch } from "./useArenaMatch";

import styles from "../duel/game.module.css";

/**
 * An Arena match at /arena/<id> (#418), from the player's view as the page's
 * render read it (`initial`, null when the match isn't theirs): connecting
 * while the pack's words load, then the match and game over, and a rematch's
 * new match.
 */
export function ArenaMatchScreen({
  id,
  initial,
}: {
  id: string;
  initial: ArenaView | null;
}) {
  const t = useTranslations();
  const { state, ...calls } = useArenaMatch(id, initial);
  // The duel fits the visible height, so a phone keyboard doesn't push it off screen.
  const visible = useViewportHeight();
  const packId = state.status === "ready" ? state.view.you.packId : null;
  const content = usePackContent(packId);
  const shell = packId ? getPackShell(packId) : null;
  const ready = state.status === "ready" && state.view.rounds.length > 0;

  return (
    <div
      className={styles.page}
      style={{ ...(shell && packVars(shell)), ...viewportVars(visible) }}
    >
      {state.status === "missing" ? (
        <RoomMessage
          name={t("nav.arena")}
          title={t("arena.missing")}
          body={t("arena.lostLine")}
        />
      ) : ready && content ? (
        <ArenaDuel view={state.view} pack={content} calls={calls} />
      ) : (
        <RoomMessage
          name={t("nav.arena")}
          title={t("versus.connecting")}
          quiet
        />
      )}
    </div>
  );
}
