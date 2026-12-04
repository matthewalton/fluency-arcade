import { useTranslations } from "next-intl";

import { Button } from "../../components/ui/Button";

import tm from "../../components/title.module.css";

/** Pixel sliders, the SETTINGS button's icon. */
function SlidersIcon() {
  return (
    <svg
      className={tm.settingsIcon}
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
 * difficulty for a minigame that has one, or Gauntlet's mode; it opens the
 * settings dialog.
 */
export function SettingsButton({
  value,
  onOpen,
}: {
  /** The setting to show (a difficulty or a mode), or null for a card without one. */
  value: string | null;
  onOpen: () => void;
}) {
  const t = useTranslations();

  return (
    <Button
      className={tm.settingsButton}
      aria-haspopup="dialog"
      onClick={onOpen}
    >
      <SlidersIcon />
      {t("title.settings")}
      {value && <span className={tm.settingsValue}>{value}</span>}
    </Button>
  );
}
