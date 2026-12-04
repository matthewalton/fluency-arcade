import { useCallback, useState } from "react";

import { keyboardTip } from "@/features/duel/keyboardTip";
import type { AnswerLang, AnyMinigame } from "@/game/types";
import { needsOwnKeyboard } from "@/lib/script";

/**
 * START for a solo duel, with the one-time keyboard tip in front of the
 * first game typed in a language with a keyboard of its own (remembered per
 * language on this device). Versus rooms never use it: their countdown is
 * shared.
 */
export function useKeyboardTip(
  minigame: Pick<AnyMinigame, "typesAnswers">,
  /** The duel's answer language (its current round's; one per duel). */
  answerLang: AnswerLang,
  start: () => void,
) {
  /** The language whose tip is open; null while it is closed. */
  const [tipFor, setTipFor] = useState<AnswerLang | null>(null);

  const onStart = useCallback(() => {
    const lang = minigame.typesAnswers ? answerLang : null;

    if (lang && needsOwnKeyboard(lang.script) && !keyboardTip.seen(lang.code)) {
      setTipFor(lang);

      return;
    }

    start();
  }, [minigame, answerLang, start]);

  const closeTip = () => {
    if (tipFor) {
      keyboardTip.remember(tipFor.code);
    }

    setTipFor(null);
    start();
  };

  // `language` is the open tip's language name; null while it is closed.
  return { onStart, language: tipFor?.name ?? null, close: closeTip };
}
