import Link from "next/link";

import type { Difficulty } from "@/game/types";
import { fill, strings } from "@/i18n/strings";
import { type GameSample, type LearnContent, learnPath } from "@/lib/learnPage";
import { languageList } from "@/lib/seo";
import { listPacks } from "@/packs";
import type { PackShell } from "@/packs/types";

import { Brand } from "./Brand";
import { LangSpan } from "./LangSpan";
import { LearnPlay } from "./LearnPlay";
import { PackFonts } from "./PackFonts";
import { packVars } from "./packVars";

import l from "./learn.module.css";

const s = strings.learn;

/** Each card's colour, in turn (board A, Hero). */
const CARD_TONES = [l.toneAccent, l.tonePlayer, l.toneRival];

/** How many of a difficulty's three bars are lit, and its colour. */
const DIFFICULTY_LOOK: Record<Difficulty, { lit: number; tone: string }> = {
  easy: { lit: 1, tone: l.tonePlayer },
  normal: { lit: 2, tone: l.toneAccent },
  hard: { lit: 3, tone: l.toneRival },
};

/** Where each of the three rising bars starts, in the icon's 9×8 art pixels. */
const BAR_TOPS = [5, 3, 0];

/**
 * A language pack's public page (`/learn/korean`; board round 28, option A
 * Hero): the language's own name, what the pack holds, one card per
 * minigame with a real item, words by difficulty, grammar points, and PLAY.
 * Rendered on the server; everything on it comes from the pack.
 */
export function LearnScreen({
  packId,
  pack,
  content,
}: {
  packId: string;
  pack: PackShell;
  content: LearnContent;
}) {
  const { target, base } = pack.meta;
  const { counts } = content;
  const parts = [
    fill(s.words, { n: counts.words, language: target.name }),
    ...(counts.sentences > 0
      ? [fill(s.sentences, { n: counts.sentences })]
      : []),
    ...(counts.grammar > 0 ? [fill(s.grammar, { n: counts.grammar })] : []),
  ];
  const others = listPacks().filter((p) => p.id !== packId);
  const credits = pack.meta.credits ?? [];

  return (
    <div className={l.page} style={packVars(pack)}>
      <PackFonts pack={pack} />
      <header className={l.bar}>
        <Brand place="publicPage" />
        <span className={l.free}>{s.free}</span>
      </header>

      <main className={l.main}>
        <section className={l.hero}>
          <span className={l.eyebrow}>
            {fill(s.eyebrow, {
              language: target.name.toUpperCase(),
              base: base.name.toUpperCase(),
            })}
          </span>
          <h1 className={l.name} lang={target.code} dir={target.dir}>
            {target.nativeName}
          </h1>
          <p className={l.lead}>
            {fill(s.lead, { counts: languageList(parts) })}
          </p>
          <LearnPlay packId={packId} size="hero" />
        </section>

        <section
          className={`${l.section} ${l.gamesSection}`}
          aria-labelledby="learn-games"
        >
          <h2 id="learn-games" className={l.heading}>
            {fill(s.games, { n: content.games.length })}
          </h2>
          <ul className={l.games}>
            {content.games.map((game, i) => (
              <li
                key={game.id}
                className={`${l.game} ${CARD_TONES[i % CARD_TONES.length]}`}
              >
                <span className={l.gameText}>
                  <span className={l.gameName}>
                    {strings.modes[game.id].toUpperCase()}
                  </span>
                  <span className={l.gameLine}>{s.gameLines[game.id]}</span>
                </span>
                <GameSampleView sample={game} />
              </li>
            ))}
          </ul>
        </section>

        <section
          className={`${l.section} ${l.wordsSection}`}
          aria-labelledby="learn-words"
        >
          <h2 id="learn-words" className={l.heading}>
            {s.wordsHeading}
          </h2>
          <div className={l.tiers}>
            {content.difficulties.map(({ difficulty, count, samples }) => {
              const look = DIFFICULTY_LOOK[difficulty];

              return (
                <div key={difficulty} className={`${l.tier} ${look.tone}`}>
                  <div className={l.tierHead}>
                    <h3 className={l.tierName}>
                      <svg
                        className={l.bars}
                        viewBox="0 0 9 8"
                        shapeRendering="crispEdges"
                        aria-hidden="true"
                      >
                        {[0, 1, 2].map((b) => (
                          <rect
                            key={b}
                            className={b < look.lit ? l.barLit : l.barOff}
                            x={b * 3}
                            y={BAR_TOPS[b]}
                            width={2}
                            height={8 - BAR_TOPS[b]}
                          />
                        ))}
                      </svg>
                      {strings.difficulty.names[difficulty]}
                    </h3>
                    <span
                      className={l.tierCount}
                      aria-label={fill(s.wordsCount, { n: count })}
                    >
                      {count}
                    </span>
                  </div>
                  <ul className={l.tierWords}>
                    {samples.map((w) => (
                      <li key={w.id} className={l.tierWord}>
                        <LangSpan t={w.word} className={l.tierTarget} />
                        <LangSpan t={w.meaning} className={l.tierMeaning} />
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        {content.grammar.length > 0 && (
          <section className={l.section} aria-labelledby="learn-grammar">
            <h2 id="learn-grammar" className={l.heading}>
              {fill(s.grammarHeading, { n: counts.grammar })}
            </h2>
            <ul className={l.grammar}>
              {content.grammar.map((g) => (
                <li key={g.id} className={l.grammarPoint}>
                  <LangSpan t={g.form} className={l.grammarForm} />
                  <LangSpan t={g.meaning} className={l.grammarMeaning} />
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className={l.closing}>
          <LearnPlay packId={packId} size="closing" />
        </div>
      </main>

      <footer className={l.footer}>
        {credits.length > 0 && (
          <p className={l.credits}>
            {strings.creditsLabel}{" "}
            {credits.map((c, i) => (
              <span key={c.url}>
                {i > 0 && "; "}
                <a href={c.url} target="_blank" rel="noreferrer">
                  {c.author}, {c.name}
                </a>{" "}
                ({c.licence})
              </span>
            ))}
          </p>
        )}
        <nav className={l.languages} aria-label={s.otherLanguages}>
          {others.map((p) => (
            <Link
              key={p.id}
              href={learnPath(p.target.name)}
              lang={p.target.code}
              dir={p.target.dir}
            >
              {p.target.nativeName.toLocaleUpperCase(p.target.code)}
            </Link>
          ))}
        </nav>
      </footer>
    </div>
  );
}

/** A minigame card's real item, drawn like a small picture of a round. */
function GameSampleView({ sample }: { sample: GameSample }) {
  switch (sample.id) {
    case "word-strike":
      return (
        <span className={`${l.sample} ${l.sampleStrike}`}>
          <LangSpan t={sample.word} className={l.sampleWord} />
          <span className={l.sampleArrow} aria-hidden="true">
            &gt;
          </span>
          <LangSpan t={sample.meaning} className={l.sampleAnswer} />
        </span>
      );
    case "gap-guard":
      return (
        <span
          className={`${l.sample} ${l.sampleGap}`}
          lang={sample.answer.lang}
          dir={sample.answer.dir}
        >
          {sample.before.text}
          <span className={l.sampleBlank}>{sample.answer.text}</span>
          {sample.after.text}
        </span>
      );
    case "multiple-choice":
      return (
        <span className={l.sampleChoices}>
          {sample.options.map((o, i) => (
            <LangSpan
              key={o.text}
              t={o}
              className={i === 0 ? l.choiceRight : l.choice}
            />
          ))}
        </span>
      );
    case "matching-pairs":
      return (
        <span className={l.sampleTiles} role="group" aria-label={s.pairsLabel}>
          {sample.tiles.map((tile) => (
            <LangSpan
              key={`${tile.text.lang}:${tile.text.text}`}
              t={tile.text}
              className={tile.picked ? l.tilePicked : l.tile}
            />
          ))}
        </span>
      );
    case "sentence-building":
      return (
        <span className={l.sampleSentence}>
          {sample.words.map((w, i) => (
            <LangSpan
              key={`${i}:${w.text}`}
              t={w}
              className={
                i === sample.words.length - 1 ? l.wordToPlace : l.wordPlaced
              }
            />
          ))}
        </span>
      );
  }
}
