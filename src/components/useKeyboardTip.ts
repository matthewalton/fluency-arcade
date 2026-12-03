import { useCallback, useState } from "react";

import type { AnswerLang, Minigame, MinigameOptions } from "@/game/types";
import { keyboardTip } from "@/lib/keyboardTip";
import { needsOwnKeyboard } from "@/lib/script";
import type { LanguagePack } from "@/packs/types";

/**
 * START for a solo duel, with the one-time keyboard tip in front of the
 * first game typed in a language with a keyboard of its own (remembered per
 * language on this device). Versus rooms never use it: their countdown is
 * shared.
 */
export function useKeyboardTip(
  pack: LanguagePack,
  minigame: Minigame,
  opts: MinigameOptions,
  start: () => void,
) {
  /** The language whose tip is open; null while it is closed. */
  const [tipFor, setTipFor] = useState<AnswerLang | null>(null);

  const onStart = useCallback(() => {
    const lang = minigame.typesAnswers
      ? minigame.sampleRound(pack, opts).answerLang
      : null;

    if (lang && needsOwnKeyboard(lang.script) && !keyboardTip.seen(lang.code)) {
      setTipFor(lang);

      return;
    }

    start();
  }, [pack, minigame, opts, start]);

  const closeTip = useCallback(() => {
    if (tipFor) {
      keyboardTip.remember(tipFor.code);
    }

    setTipFor(null);
    start();
  }, [tipFor, start]);

  // `language` is the open tip's language name; null while it is closed.
  return { onStart, language: tipFor?.name ?? null, close: closeTip };
}
