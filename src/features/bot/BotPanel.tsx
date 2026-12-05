"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

import { BOT_IDS, type BotId, BOTS } from "@/config/game";
import type { Direction } from "@/game/types";
import type { PackShell } from "@/packs/types";

import { buttonClass } from "../../components/ui/Button";
import { Panel } from "../../components/ui/Panel";
import { ToggleGroup } from "../../components/ui/ToggleGroup";
import { DirectionSwitch } from "../settings/SettingsSwitches";
import { BotFace } from "./BotFace";

import tm from "../../components/title.module.css";
import styles from "../duel/game.module.css";
import g from "../versus/versusPick.module.css";
import b from "./bot.module.css";

/**
 * The Versus area's panel in BOT mode (round 43, CpuBDesk): the row of bots
 * in place of DIFFICULTY (a bot's level is the tiers its games deal from),
 * the picked bot's personality, DIRECTION where Word Strike is played, and
 * PLAY, a link to the bot game with its setup in the URL.
 */
export function BotPanel({
  pack,
  bot,
  onBot,
  direction,
  onDirection,
  showDirection,
  href,
}: {
  pack: PackShell;
  bot: BotId;
  onBot: (bot: BotId) => void;
  direction: Direction;
  onDirection: (d: Direction) => void;
  showDirection: boolean;
  /** The bot game PLAY opens. */
  href: string;
}) {
  const t = useTranslations();

  return (
    <Panel className={`${g.panel} ${b.panel}`} aria-labelledby="versus-bot">
      <h2 id="versus-bot" className={styles.srOnly}>
        {t("bots.panelTitle")}
      </h2>
      <div className={`${tm.settings} ${g.settings}`}>
        <span className={g.label} aria-hidden="true">
          {t("bots.rival")}
        </span>
        <div className={g.difficulty}>
          <ToggleGroup
            label={t("bots.rival")}
            options={BOT_IDS}
            value={bot}
            onValueChange={onBot}
            className={b.bots}
            optionClassName={() => b.botOption}
            renderOption={(id) => (
              <>
                <BotFace bot={id} expression="idle" className={b.botFace} />
                <span className={b.botName}>{BOTS[id].name}</span>
                <span className={b.botLevel}>
                  {t(`bots.levels.${BOTS[id].level}`)}
                </span>
              </>
            )}
          />
        </div>
        <p className={b.botLine}>{t(`bots.lines.${bot}`)}</p>
        <span
          className={`${g.label} ${g.directionLabel} ${showDirection ? "" : g.hidden}`}
          aria-hidden="true"
        >
          {t("versus.direction")}
        </span>
        <div className={`${g.direction} ${showDirection ? "" : g.hidden}`}>
          <DirectionSwitch
            pack={pack}
            value={direction}
            onChange={onDirection}
          />
        </div>
        <div className={g.action}>
          <Link
            href={href}
            className={buttonClass(`${g.go} ${b.play}`, "primary")}
          >
            {t("bots.play")}
          </Link>
        </div>
      </div>
    </Panel>
  );
}
