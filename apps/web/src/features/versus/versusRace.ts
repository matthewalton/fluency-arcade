/**
 * A versus Typing race (ADR 0012): the text the server deals both seats, and
 * how it judges and counts their finished words. Plain functions shared by
 * the server referee, the race screen and the tests; relative imports keep
 * it loadable by `node --test`.
 */
import { RACE } from "@fluency-arcade/core/config/game";
import type { RaceMiss } from "@fluency-arcade/core/game/minigames/typing-race/raceRounds";
import {
  dealAhead,
  gapPiece,
  type RacePiece,
  racePool,
  type RaceText,
  startRaceDraw,
  wordPiece,
} from "@fluency-arcade/core/game/minigames/typing-race/raceText";
import { isRightWord } from "@fluency-arcade/core/game/minigames/typing-race/raceWord";
import {
  answerLang,
  type Difficulty,
  langText,
  type Round,
} from "@fluency-arcade/core/game/types";
import { itemTier } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";

import type { Seat } from "./versus.ts";

/** Joins the race's pieces' prompt ids into the one prompt id its round is dealt as. */
const RACE_SEPARATOR = ",";

/**
 * A race's text as one prompt id: its pieces' ids (gap sentences, or words)
 * joined in the order both seats type them, so the round keeps its text
 * after the room deals a new draw. The solo draw for the text and
 * difficulty, dealt until nobody can run out in a run.
 */
export const dealRace = (
  pack: LanguagePack,
  text: RaceText,
  difficulty: Difficulty,
): string =>
  dealAhead(startRaceDraw(racePool(pack, text, difficulty)), RACE.versusWords)
    .map((piece) => piece.promptId)
    .join(RACE_SEPARATOR);

/**
 * A race's pieces from its prompt id. A gap sentence's id is looked up
 * first: SENTENCES deals words when the difficulty has no sentences.
 * Retired items still resolve (ADR 0007).
 */
export function racePiecesOf(
  pack: LanguagePack,
  promptId: string,
): RacePiece[] {
  return promptId.split(RACE_SEPARATOR).map((id) => {
    const gap = pack.gaps.find((g) => g.id === id);
    const word = gap ? undefined : pack.words.find((w) => w.id === id);

    if (gap) {
      return gapPiece(gap);
    }

    if (!word) {
      throw new Error(`Unknown race piece ${id} in ${pack.meta.id}`);
    }

    return wordPiece(word);
  });
}

/** The words of the dealt text, in order: what each seat's finished words are judged against. */
export const raceWordsOf = (pack: LanguagePack, promptId: string) =>
  racePiecesOf(pack, promptId).flatMap((piece) => piece.words);

/** Where a seat stands in the race: words finished, and how many of them the server judged right. */
export interface RaceProgress {
  finished: number;
  right: number;
}

/**
 * A seat's progress from its finished words as typed (null before the
 * first), each judged against the dealt word in its place with solo's
 * exact-match rule.
 */
export function raceProgress(
  words: readonly string[],
  typed: readonly string[] | null,
): RaceProgress {
  const finished = typed ?? [];

  return {
    finished: finished.length,
    right: finished.filter((t, i) => isRightWord(words[i] ?? "", t)).length,
  };
}

/** Who won the race: more words right; null on a tie, a draw. */
export function raceWinner(progress: Record<Seat, RaceProgress>): Seat | null {
  const { p1, p2 } = progress;

  return p1.right > p2.right ? "p1" : p2.right > p1.right ? "p2" : null;
}

/**
 * A seat's finished words after a progress send: `words`, finished from
 * word `from` on, added to the `stored` ones. Null unless they start where
 * the stored ones end, so a send repeated or overtaken changes nothing and
 * no word is rewritten, and unless they stay within the `dealt` words.
 */
export function appendTyped(
  stored: readonly string[] | null,
  from: number,
  words: readonly string[],
  dealt: number,
): string[] | null {
  const before = stored ?? [];

  return words.length > 0 &&
    from === before.length &&
    from + words.length <= dealt
    ? [...before, ...words]
    : null;
}

/**
 * A race as a versus round, asking its first piece of text typed out
 * (`typing`), so the room's one round has a prompt like any other. Its
 * prompt id keeps the whole text, which the race screen deals from.
 */
export function raceRound(pack: LanguagePack, promptId: string): Round {
  const { target, base } = pack.meta;
  const [piece] = racePiecesOf(pack, promptId);
  const text = piece.words.join(" ");

  return {
    itemId: piece.itemId,
    promptId,
    tier: itemTier(pack, piece.itemId),
    promptKind: "typing",
    prompt: langText(target, text),
    ...(piece.translation != null && {
      translation: langText(base, piece.translation),
    }),
    accepted: [text],
    reveal: langText(target, text),
    answerLang: answerLang(target),
  };
}

/** A seat's mistyped words at game over, from its finished words as the server kept them. */
export function raceMissesOf(
  pieces: readonly RacePiece[],
  typed: readonly string[],
): RaceMiss[] {
  const words = pieces.flatMap((piece) =>
    piece.words.map((shown) => ({ shown, piece })),
  );

  return typed.flatMap((t, i) => {
    const word = words.at(i);

    return word && !isRightWord(word.shown, t)
      ? [{ shown: word.shown, typed: t, piece: word.piece }]
      : [];
  });
}
