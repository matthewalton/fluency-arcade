import type { ChoiceMark } from "@fluency-arcade/core/game/minigames/shared/choiceMark";

import { Button, type ButtonProps } from "./Button";

import u from "./ui.module.css";

const MARK_CLASS: Record<ChoiceMark, string> = {
  right: u.choiceRight,
  wrong: u.choiceWrong,
  reveal: u.choiceReveal,
};

/**
 * One option of a pick-one prompt (Gap Guard): a white tile in the words
 * font with its number key in the corner. `mark` colours it once judged.
 * Silent: the answer's own duel sound plays instead of a click.
 */
export function ChoiceButton({
  keyNumber,
  mark,
  className,
  keyClassName,
  children,
  ...props
}: Omit<ButtonProps, "variant"> & {
  keyNumber: number;
  mark?: ChoiceMark;
  /** Listening draws the number as a badge beside the text instead of in the corner. */
  keyClassName?: string;
}) {
  return (
    <Button
      silent
      className={`${u.choice} ${mark ? MARK_CLASS[mark] : ""} ${className ?? ""}`}
      {...props}
    >
      <span className={keyClassName ?? u.choiceKey} aria-hidden="true">
        {keyNumber}
      </span>
      {children}
    </Button>
  );
}
