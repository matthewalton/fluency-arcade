"use client";

import { setSoundOn } from "@/features/sound/sound";
import { useSoundOn } from "@/features/sound/soundSetting";
import { useStrings } from "@/i18n/StringsProvider";

import { SpeakerIcon } from "../../components/icons/SpeakerIcon";
import { Button } from "../../components/ui/Button";

import n from "../../components/nav.module.css";

/**
 * The sound button: turns sound effects and UI sounds on or off in this
 * browser (ADR 0016). It plays no click of its own: turning sound on beeps.
 * Its name never changes; `aria-pressed` says whether sound is on. A click
 * doesn't take focus, so muting mid-round leaves the cursor in the answer
 * field. Size and place come from the bar it sits in.
 */
export function SoundButton({ className }: { className: string }) {
  const strings = useStrings();

  const on = useSoundOn();

  return (
    <Button
      variant="icon"
      className={`${n.soundButton} ${className}`}
      aria-label={strings.sound.buttonAria}
      aria-pressed={on}
      title={on ? strings.sound.on : strings.sound.off}
      onMouseDown={(e) => e.preventDefault()}
      silent
      onClick={() => setSoundOn(!on)}
    >
      <SpeakerIcon on={on} className={n.soundIcon} />
    </Button>
  );
}
