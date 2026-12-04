import type { GameSample } from "@/features/learn/learnPage";
import { fill } from "@/i18n/fill";
import { defaultStrings } from "@/i18n/interfaceText";

import { LearnGameSample } from "./LearnGameSample";

import l from "./learn.module.css";

const s = defaultStrings.learn;

/** Each card's colour, in turn (board A, Hero). */
const CARD_TONES = [l.toneAccent, l.tonePlayer, l.toneRival];

/** The learn page's minigame cards, each with a real item from the pack. */
export function LearnGames({ games }: { games: GameSample[] }) {
  return (
    <section
      className={`${l.section} ${l.gamesSection}`}
      aria-labelledby="learn-games"
    >
      <h2 id="learn-games" className={l.heading}>
        {fill(s.games, { n: games.length })}
      </h2>
      <ul className={l.games}>
        {games.map((game, i) => (
          <li
            key={game.id}
            className={`${l.game} ${CARD_TONES[i % CARD_TONES.length]}`}
          >
            <span className={l.gameText}>
              <span className={l.gameName}>
                {defaultStrings.modes[game.id].toUpperCase()}
              </span>
              <span className={l.gameLine}>{s.gameLines[game.id]}</span>
            </span>
            <LearnGameSample sample={game} />
          </li>
        ))}
      </ul>
    </section>
  );
}
