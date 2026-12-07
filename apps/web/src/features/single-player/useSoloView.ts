import { narrowMissed } from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { practiceWayOf } from "@fluency-arcade/core/game/minigames/shared/ids";
import type { Direction } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useReducer, useState } from "react";

import { takeShownMinigame } from "@/features/single-player/minigameLink";
import { soloView } from "@/features/single-player/soloView";
import type { MissedLists } from "@/features/study/missedLists";
import { takePractice } from "@/features/study/practiceLink";
import { getMinigame, MINIGAMES, practicePool } from "@/game/minigames";

import { GAUNTLET_ID } from "./soloCards";

/**
 * The solo screen's view (menu or duel) and the ways to change it: play a
 * minigame, go back to the menu, or land on a Wordbook practice link or
 * a hub tip's minigame.
 * `direction` is the saved way a practice link falls back to; `missed` is
 * the account's missed items, read with the page, that a practice deals.
 */
export function useSoloView(
  pack: LanguagePack | null,
  direction: Direction,
  missed: MissedLists | null,
) {
  const [view, dispatch] = useReducer(soloView, {
    minigameId: MINIGAMES[0].id,
    duel: null,
  });

  // The page is kept (hidden) between visits. Coming back by a link (not
  // back or forward) never shows a practice duel from an earlier visit.
  const { bfcacheId } = useRouter();
  const [visit, setVisit] = useState(bfcacheId);

  if (visit !== bfcacheId) {
    setVisit(bfcacheId);
    dispatch({ type: "newVisit" });
  }

  // Arriving from a Wordbook practice link: that way's duel, set to practise,
  // before the first paint. A layout effect rather than state set up on mount,
  // because it must run each time the kept page is shown; the state it sets
  // renders before the browser paints, so the menu never shows. Only accounts
  // see practice links.
  useLayoutEffect(() => {
    // Arriving from a hub tip: the menu, at its minigame's card.
    const shown = takeShownMinigame();

    if (shown) {
      dispatch({ type: "show", minigameId: shown });
    }

    // Nothing is taken before the pack's content is there; this runs again when it lands.
    if (!pack) {
      return;
    }

    const taken = takePractice();
    const found = taken && practiceWayOf(taken.kind);
    const minigame = found && getMinigame(found.minigame);

    if (!found || !minigame?.hasContent(pack)) {
      return;
    }

    const way = found.direction ?? direction;

    dispatch({
      type: "play",
      minigameId: minigame.id,
      practice: {
        direction: way,
        // The Wordbook's filtered items, when it was filtered.
        itemIds:
          (missed &&
            practicePool(
              minigame,
              pack,
              narrowMissed(missed, taken.itemIds),
              way,
            )) ??
          [],
      },
    });
  }, [pack, direction, missed]);

  const play = (id: string) => {
    // Not before the pack's content is there: it says whether this minigame
    // has anything to ask (a Gauntlet run deals only the games that do).
    if (!pack || (id !== GAUNTLET_ID && !getMinigame(id).hasContent(pack))) {
      return;
    }

    dispatch({ type: "play", minigameId: id });
  };

  return { view, play, toMenu: () => dispatch({ type: "menu" }) };
}
