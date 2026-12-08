"use client";

import { useTranslations } from "next-intl";

import { setSoundOn } from "@/features/sound/sound";
import { useSoundOn } from "@/features/sound/soundSetting";

import { SpeakerIcon } from "../../components/icons/SpeakerIcon";
import { MenuCheckboxItem } from "../../components/ui/Menu";

import a from "../account/account.module.css";

/**
 * The account menu's SOUND row (round 54, option B): the same setting as the
 * sound button, with an OFF / ON switch that shows which it is. Screen
 * readers hear SOUND, checked or not checked.
 */
export function SoundMenuRow() {
  const t = useTranslations();

  const on = useSoundOn();

  return (
    <MenuCheckboxItem
      checked={on}
      onCheckedChange={setSoundOn}
      className={a.menuRow}
    >
      <SpeakerIcon on={on} className={a.soundIcon} />
      <span className={a.menuRowName}>{t("sound.menu")}</span>
      <span className={a.soundSwitch} aria-hidden="true">
        <span className={on ? undefined : a.soundSwitchNow}>
          {t("sound.menuOff")}
        </span>
        <span className={on ? a.soundSwitchNow : undefined}>
          {t("sound.menuOn")}
        </span>
      </span>
    </MenuCheckboxItem>
  );
}
