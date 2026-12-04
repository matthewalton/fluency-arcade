import { GAUNTLET } from "@/config/game";
import type { GauntletMode } from "@/features/gauntlet/gauntlet";
import type { RoundMinigameId } from "@/game/minigames/shared/ids";
import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";

import { GameIcon } from "../../components/icons/GameIcon";
import { HeartRow } from "../../components/ui/PixelHeart";

import g from "./gauntlet.module.css";

/** A mode's hearts, with their number for screen readers. */
export function ModeHearts({
  mode,
  className,
}: {
  mode: GauntletMode;
  className?: string;
}) {
  const strings = useStrings();

  const n = GAUNTLET.hearts[mode];

  return (
    <span className={`${g.hearts} ${className ?? ""}`}>
      <HeartRow
        count={n}
        max={n}
        color="var(--rival)"
        breakingIndex={null}
        fxKey={0}
        label={
          n === 1
            ? strings.gauntlet.heartAria
            : fill(strings.gauntlet.heartsAria, { n })
        }
      />
    </span>
  );
}

/** Small game tiles, each a game's icon on a light square. */
export function GameTiles({
  games,
  className,
}: {
  games: readonly RoundMinigameId[];
  className?: string;
}) {
  return games.map((game) => (
    <span key={game} className={`${g.tile} ${className ?? ""}`}>
      <GameIcon pick={game} className={g.tileIcon} />
    </span>
  ));
}
