import type { Difficulty } from "@/game/types";
import { strings } from "@/i18n/strings";

import { Button } from "./ui/Button";

import t from "./title.module.css";

/** Pixel sliders, the SETTINGS button's icon. */
function SlidersIcon() {
  return (
    <svg
      className={t.settingsIcon}
      viewBox="0 0 9 9"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M0 1h9v1h-9zM0 4h9v1h-9zM0 7h9v1h-9zM2 0h2v3h-2zM5 3h2v3h-2zM3 6h2v3h-2z"
      />
    </svg>
  );
}

/**
 * The phone and tablet SETTINGS button above the carousel, showing the
 * difficulty for a minigame that has one; it opens the settings dialog.
 */
export function SettingsButton({
  difficulty,
  onOpen,
}: {
  /** The difficulty to show, or null for a minigame without one. */
  difficulty: Difficulty | null;
  onOpen: () => void;
}) {
  return (
    <Button
      className={t.settingsButton}
      aria-haspopup="dialog"
      onClick={onOpen}
    >
      <SlidersIcon />
      {strings.title.settings}
      {difficulty && (
        <span className={t.settingsValue}>
          {strings.difficulty.names[difficulty]}
        </span>
      )}
    </Button>
  );
}
