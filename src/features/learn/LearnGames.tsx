import type { GameSample } from "@/features/learn/learnPage";
import { getShellTranslations } from "@/i18n/shellTranslations";

import { LearnGameSample } from "./LearnGameSample";

import l from "./learn.module.css";

/** Each card's colour, in turn (board A, Hero). */
const CARD_TONES = [l.toneAccent, l.tonePlayer, l.toneRival];

/** The learn page's minigame cards, each with a real item from the pack. */
export async function LearnGames({ games }: { games: GameSample[] }) {
  const t = await getShellTranslations();

  return (
    <section
      className={`${l.section} ${l.gamesSection}`}
      aria-labelledby="learn-games"
    >
      <h2 id="learn-games" className={l.heading}>
        {t("learn.games", { n: games.length })}
      </h2>
      <ul className={l.games}>
        {games.map((game, i) => (
          <li
            key={game.id}
            className={`${l.game} ${CARD_TONES[i % CARD_TONES.length]}`}
          >
            <span className={l.gameText}>
              <span className={l.gameName}>
                {t(`modes.${game.id}`).toUpperCase()}
              </span>
              <span className={l.gameLine}>
                {t(`learn.gameLines.${game.id}`)}
              </span>
            </span>
            <LearnGameSample sample={game} />
          </li>
        ))}
      </ul>
    </section>
  );
}
