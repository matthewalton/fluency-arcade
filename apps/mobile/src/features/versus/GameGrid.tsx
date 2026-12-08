import {
  gameCards,
  type GamePick,
  toggleTick,
} from "@fluency-arcade/core/features/versus/gameCards";
import type { VersusMinigameId } from "@fluency-arcade/core/game/minigames/shared/ids";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { usePlaySound } from "@/features/sound/usePlaySound";

import { GameCard } from "./GameCard";

const COLUMNS = 3;

/** The cards in rows of three, the last row's gaps left empty. */
const rowsOf = <T,>(cards: readonly T[]): (T | null)[][] =>
  Array.from({ length: Math.ceil(cards.length / COLUMNS) }, (_, r) =>
    Array.from(
      { length: COLUMNS },
      (_, c) => cards.at(r * COLUMNS + c) ?? null,
    ),
  );

/**
 * The Versus game grid (round 37, VsPickD, at phone width): a card per
 * versus minigame and RANDOM last, three to a row. Pressing a game picks it;
 * pressing RANDOM picks RANDOM, and pressing it again goes back to one game.
 * While RANDOM is picked, pressing a game ticks or unticks it, at least two
 * staying ticked. A game with nothing to deal, or LISTENING without a voice,
 * is greyed.
 */
export function GameGrid({
  value,
  ticked,
  dealable,
  onPick,
  onTick,
}: {
  value: GamePick;
  ticked: readonly VersusMinigameId[];
  dealable: (m: VersusMinigameId) => boolean;
  onPick: (pick: GamePick) => void;
  onTick: (ticked: VersusMinigameId[]) => void;
}) {
  const t = useTranslations();
  const playSound = usePlaySound();
  const random = value === "random";

  const press = (pick: GamePick) => {
    if (pick === "random" || !random) {
      playSound("toggle");
      onPick(pick);

      return;
    }

    const next = toggleTick(ticked, pick);

    if (next) {
      playSound("toggle");
      onTick(next);
    }
  };

  return (
    <View
      accessibilityRole={random ? undefined : "radiogroup"}
      accessibilityLabel={random ? t("versus.gamesAria") : t("modesLabel")}
      style={styles.grid}
    >
      {rowsOf(gameCards({ pick: value, ticked, dealable })).map((row) => (
        <View key={row[0]?.pick} style={styles.row}>
          {row.map((c, i) =>
            c ? (
              <GameCard
                key={c.pick}
                card={c}
                random={random}
                name={
                  c.pick === "random"
                    ? t("versus.random")
                    : t(`modes.${c.pick}`).toUpperCase()
                }
                onPress={() => press(c.pick)}
              />
            ) : (
              // The last row's empty places keep the columns in line.
              <View key={i} style={styles.empty} />
            ),
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  // Room for the picked card's shadow.
  grid: { gap: 10, paddingRight: 4, paddingBottom: 4 },
  row: { flexDirection: "row", gap: 10 },
  // A card's border and padding too: Yoga adds them to each place's share, so a bare place comes out narrower.
  empty: {
    flex: 1,
    paddingHorizontal: 8,
    borderWidth: 3,
    borderColor: "transparent",
  },
});
