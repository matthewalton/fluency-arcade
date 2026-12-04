import type { Miss, Round } from "@/game/types";
import { useStrings } from "@/i18n/StringsProvider";

import {
  LangSpan,
  wordBreakStyle,
  WordWithReading,
} from "../../components/LangSpan";
import { ClockIcon, CrossIcon, TickIcon } from "./ReviewIcons";

import game from "./game.module.css";
import styles from "./gameOver.module.css";

/** The rounds lost, each as what was asked, the accepted answer and what the player did. */
export function ReviewList({ misses }: { misses: Miss[] }) {
  const strings = useStrings();

  return (
    <section className={styles.review} aria-labelledby="review-heading">
      <h2 id="review-heading" className={styles.heading}>
        {strings.toReview}
      </h2>
      <ol className={styles.list}>
        {misses.map((miss, i) => (
          <MissRow key={i} miss={miss} />
        ))}
      </ol>
    </section>
  );
}

function MissRow({ miss }: { miss: Miss }) {
  const strings = useStrings();

  const { round } = miss;
  // A gap round's own prompt is the answer's sentence, so its translation is what was asked.
  const asked = round.gap ? round.translation : round.prompt;

  return (
    <li className={styles.row}>
      {asked && (
        <span
          className={styles.asked}
          lang={asked.lang}
          dir={asked.dir}
          style={wordBreakStyle(asked)}
        >
          <WordWithReading text={asked.text} reading={asked.reading} />
        </span>
      )}
      <span className={`${styles.line} ${styles.answer}`}>
        <TickIcon />
        <Answer round={round} />
      </span>
      {miss.reason === "timeout" ? (
        <span className={`${styles.line} ${styles.slow}`}>
          <ClockIcon />
          {strings.tooSlowShort}
        </span>
      ) : (
        miss.given && (
          <span className={`${styles.line} ${styles.given}`}>
            <CrossIcon />
            <span className={game.srOnly}>{strings.youAnswered}</span>
            <span
              className={styles.givenAnswer}
              lang={round.answerLang.code}
              dir={round.answerLang.dir}
            >
              {miss.given}
            </span>
          </span>
        )
      )}
    </li>
  );
}

/** The accepted answer; a gap round's is its whole sentence with the missing piece marked. */
function Answer({ round }: { round: Round }) {
  if (!round.gap) {
    return <LangSpan t={round.reveal} />;
  }

  return (
    <span
      lang={round.prompt.lang}
      dir={round.prompt.dir}
      style={wordBreakStyle(round.prompt)}
    >
      {round.gap.before}
      <LangSpan t={round.reveal} className={styles.piece} />
      {round.gap.after}
    </span>
  );
}
