import Link from "next/link";

import { showMinigame } from "@/features/single-player/minigameLink";

import { buttonClass } from "../../components/ui/Button";
import { GAUNTLET_ID } from "../single-player/soloCards";

/** A yellow button-like link to the Single player area, at Gauntlet's card. */
export function GauntletLink({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  return (
    <Link
      href="/play"
      onClick={() => showMinigame(GAUNTLET_ID)}
      className={buttonClass(className, "primary")}
    >
      {label}
    </Link>
  );
}
