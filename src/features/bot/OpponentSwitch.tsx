"use client";

import { useTranslations } from "next-intl";

import { ToggleGroup } from "../../components/ui/ToggleGroup";
import type { Opponent } from "./botChoice";

import b from "./bot.module.css";

const OPPONENTS = ["player", "bot"] as const satisfies readonly Opponent[];

/** PLAYER | BOT over the Versus area's settings panel (round 43, option B). */
export function OpponentSwitch({
  value,
  onChange,
}: {
  value: Opponent;
  onChange: (o: Opponent) => void;
}) {
  const t = useTranslations();

  return (
    <ToggleGroup
      label={t("bots.opponentAria")}
      options={OPPONENTS}
      value={value}
      onValueChange={onChange}
      className={b.opponents}
      optionClassName={(o) => `${b.opponent} ${b[`opponent_${o}`]}`}
      renderOption={(o) => t(`bots.${o}`)}
    />
  );
}
