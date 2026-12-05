import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import type { DuelState } from "@/game/duel";

import { HeartRow } from "../../components/ui/PixelHeart";

import styles from "../duel/game.module.css";
import v from "./versus.module.css";

/** A player's pairs on a shared Matching pairs board, in their claimed tiles' colour. */
function PairCount({
  n,
  who,
  rival,
}: {
  n: number;
  who: string;
  rival: boolean;
}) {
  const t = useTranslations();

  return (
    <span
      role="img"
      aria-label={t("versus.pairsAria", { who, n })}
      className={`${v.pairCount} ${rival ? v.pairCountRival : ""}`}
    >
      {n}
    </span>
  );
}

/**
 * Your hearts pinned to the left edge, the other player's to the right, names on the inner side,
 * so a long name truncates instead of moving the hearts (ADR 0005: solo draws stage progress there instead).
 * On a shared Matching pairs board each side also counts that player's pairs, innermost, on the name's line.
 * A bot game adds the bot's face before its name, MISSED after it, and its bubble on a line of its own under its hearts.
 */
export function VersusHud({
  state,
  rivalName,
  pairs,
  rivalFace,
  rivalTag,
  rivalBubble,
}: {
  state: DuelState;
  rivalName: string;
  /** Each player's pairs on the shared board; absent for the other games. */
  pairs?: { you: number; rival: number };
  /** A bot game: the bot's face, its MISSED tag, and its bubble. */
  rivalFace?: ReactNode;
  rivalTag?: ReactNode;
  rivalBubble?: ReactNode;
}) {
  const t = useTranslations();

  const { hearts, maxHearts, outcome, fxKey, phase } = state;
  const breaking = (side: "you" | "rival") =>
    phase === "resolving" && outcome?.loser === side ? hearts[side] : null;

  return (
    <div
      className={`${styles.hud} ${v.hud} ${rivalBubble ? v.hudBubbled : ""}`}
    >
      <div className={`${styles.hudSide} ${v.hudSide}`}>
        <HeartRow
          count={hearts.you}
          max={maxHearts}
          color="var(--player)"
          breakingIndex={breaking("you")}
          fxKey={fxKey}
          label={t("heartsAria", {
            who: t("you"),
            n: hearts.you,
            max: maxHearts,
          })}
        />
        <span className={v.hudWho}>
          <span className={styles.hudLabel}>{t("you")}</span>
          {pairs && <PairCount n={pairs.you} who={t("you")} rival={false} />}
        </span>
      </div>
      <div className={`${styles.hudSide} ${v.hudSide} ${v.rivalSide}`}>
        <span className={v.hudWho}>
          {pairs && <PairCount n={pairs.rival} who={rivalName} rival />}
          {rivalFace}
          <span className={v.rivalName} title={rivalName}>
            {rivalName}
          </span>
          {rivalTag}
        </span>
        <HeartRow
          count={hearts.rival}
          max={maxHearts}
          color="var(--rival)"
          breakingIndex={breaking("rival")}
          fxKey={fxKey}
          label={t("heartsAria", {
            who: rivalName,
            n: hearts.rival,
            max: maxHearts,
          })}
        />
      </div>
      {rivalBubble && <div className={v.hudBubbleRow}>{rivalBubble}</div>}
    </div>
  );
}
