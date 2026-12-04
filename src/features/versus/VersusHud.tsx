import type { DuelState } from "@/game/duel";
import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";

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
  const strings = useStrings();

  return (
    <span
      role="img"
      aria-label={fill(strings.versus.pairsAria, { who, n })}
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
 */
export function VersusHud({
  state,
  rivalName,
  pairs,
}: {
  state: DuelState;
  rivalName: string;
  /** Each player's pairs on the shared board; absent for the other games. */
  pairs?: { you: number; rival: number };
}) {
  const strings = useStrings();

  const { hearts, maxHearts, outcome, fxKey, phase } = state;
  const breaking = (side: "you" | "rival") =>
    phase === "resolving" && outcome?.loser === side ? hearts[side] : null;

  return (
    <div className={`${styles.hud} ${v.hud}`}>
      <div className={`${styles.hudSide} ${v.hudSide}`}>
        <HeartRow
          count={hearts.you}
          max={maxHearts}
          color="var(--player)"
          breakingIndex={breaking("you")}
          fxKey={fxKey}
          label={fill(strings.heartsAria, {
            who: strings.you,
            n: hearts.you,
            max: maxHearts,
          })}
        />
        <span className={v.hudWho}>
          <span className={styles.hudLabel}>{strings.you}</span>
          {pairs && <PairCount n={pairs.you} who={strings.you} rival={false} />}
        </span>
      </div>
      <div className={`${styles.hudSide} ${v.hudSide} ${v.rivalSide}`}>
        <span className={v.hudWho}>
          {pairs && <PairCount n={pairs.rival} who={rivalName} rival />}
          <span className={v.rivalName} title={rivalName}>
            {rivalName}
          </span>
        </span>
        <HeartRow
          count={hearts.rival}
          max={maxHearts}
          color="var(--rival)"
          breakingIndex={breaking("rival")}
          fxKey={fxKey}
          label={fill(strings.heartsAria, {
            who: rivalName,
            n: hearts.rival,
            max: maxHearts,
          })}
        />
      </div>
    </div>
  );
}
