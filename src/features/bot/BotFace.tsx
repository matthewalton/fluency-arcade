import { type BotId, BOTS } from "@/config/game";

import type { BotExpression } from "./botExpression";

/** Each bot's head and its own eyes and mouth, on a 9 × 9 grid (board BotRoster). */
const FACES: Record<BotId, { head: string; eyes: string; mouth: string }> = {
  pip: {
    head: "M2 1h5v1h-5zM1 2h7v6h-7zM2 8h5v1h-5z",
    eyes: "M3 4h1v1h-1zM5 4h1v1h-1z",
    mouth: "M3 6h3v1h-3z",
  },
  dash: {
    head: "M4 0h1v1h-1zM1 1h7v1h-7zM0 2h9v6h-9zM1 8h7v1h-7z",
    eyes: "M2 4h2v1h-2zM5 4h2v1h-2z",
    mouth: "M3 6h3v1h-3z",
  },
  sage: {
    head: "M1 0h7v1h-7zM0 1h9v7h-9zM2 8h5v1h-5z",
    eyes: "M2 4h2v1h-2zM5 4h2v1h-2z",
    mouth: "M4 6h1v1h-1z",
  },
  blitz: {
    head: "M0 0h2v1h-2zM7 0h2v1h-2zM1 1h7v1h-7zM0 2h9v6h-9zM1 8h7v1h-7z",
    eyes: "M2 3h1v1h-1zM3 4h1v1h-1zM6 3h1v1h-1zM5 4h1v1h-1z",
    mouth: "M3 6h3v1h-3z",
  },
};

/** The same smile, frown and crossed-out eyes for every bot. */
const SMILE = "M2 5h1v1h-1zM6 5h1v1h-1zM3 6h3v1h-3z";
const FROWN = "M3 6h3v1h-3zM2 7h1v1h-1zM6 7h1v1h-1z";
const CROSSED =
  "M1 3h1v1h-1zM3 3h1v1h-1zM2 4h1v1h-1zM1 5h1v1h-1zM3 5h1v1h-1zM5 3h1v1h-1zM7 3h1v1h-1zM6 4h1v1h-1zM5 5h1v1h-1zM7 5h1v1h-1z";
const FLAT = "M3 7h3v1h-3z";

function features(bot: BotId, expression: BotExpression): string {
  const { eyes, mouth } = FACES[bot];

  switch (expression) {
    case "idle":
      return eyes + mouth;
    case "pleased":
      return eyes + SMILE;
    case "annoyed":
      return eyes + FROWN;
    case "out":
      return CROSSED + FLAT;
  }
}

/** A bot's pixel face in its colour, with one of its four expressions; decorative, as its name always shows beside it. */
export function BotFace({
  bot,
  expression,
  className,
}: {
  bot: BotId;
  expression: BotExpression;
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 9 9"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path fill={BOTS[bot].color} d={FACES[bot].head} />
      <path fill="var(--board)" d={features(bot, expression)} />
    </svg>
  );
}
