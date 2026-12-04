"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { GAUNTLET_MODES } from "@/config/game";
import type { GauntletMode } from "@/features/gauntlet/gauntlet";
import { type Period, PERIODS } from "@/features/leaderboard/leaderboard";
import type { Leaderboards } from "@/features/leaderboard/server/data/leaderboard";
import { langText } from "@/game/types";
import { weekLeftText } from "@/lib/dates";
import { useClock } from "@/lib/useClock";
import { msUntilNextWeek } from "@/lib/week";

import { LangSpan } from "../../components/LangSpan";
import { Tab, TabList, Tabs } from "../../components/ui/Tabs";
import { ToggleGroup } from "../../components/ui/ToggleGroup";
import { ModeHearts } from "../gauntlet/GauntletParts";
import { AreaScreen } from "../hub/AreaScreen";
import { GauntletLink } from "./GauntletLink";
import { LeaderboardBoard } from "./LeaderboardBoard";

import g from "../gauntlet/gauntlet.module.css";
import lb from "./leaderboard.module.css";

/** The mode in the URL (`?mode=ultra`), so a reload or the back button keeps it; NORMAL by default. */
function useModeParam(): [GauntletMode, (mode: GauntletMode) => void] {
  const params = useSearchParams();
  const mode = params.get("mode") === "ultra" ? "ultra" : "normal";

  const setMode = (next: GauntletMode) => {
    const query = new URLSearchParams(params);

    if (next === "normal") {
      query.delete("mode");
    } else {
      query.set("mode", next);
    }

    const search = query.toString();

    // The boards for both modes are already here: change the URL only, no render on the server.
    window.history.replaceState(
      null,
      "",
      search ? `?${search}` : window.location.pathname,
    );
  };

  return [mode, setMode];
}

/**
 * `/leaderboard` (round 39, option C): the NORMAL / ULTRA switch, then the
 * chosen pack's THIS WEEK and ALL TIME boards side by side, or as two tabs
 * on a phone and a tablet held upright. All four boards are read on the
 * server, so switching mode or tab shows them at once.
 */
export function LeaderboardScreen({
  leaderboards,
}: {
  leaderboards: Leaderboards;
}) {
  const t = useTranslations();

  const [mode, setMode] = useModeParam();
  const [period, setPeriod] = useState<Period>("week");
  const now = useClock(leaderboards.now);
  const weekLeft = weekLeftText(msUntilNextWeek(new Date(now)), t);

  return (
    <AreaScreen screen="leaderboard">
      {({ pack, openSignIn }) => {
        const language = langText(
          pack.meta.target,
          pack.meta.target.nativeName,
        );

        return (
          <main className={lb.screen}>
            <ToggleGroup
              label={t("gauntlet.modeLabel")}
              options={GAUNTLET_MODES}
              value={mode}
              onValueChange={setMode}
              className={lb.modes}
              optionClassName={() => lb.mode}
              renderOption={(m) => (
                <>
                  <ModeHearts mode={m} className={g.optionHearts} />
                  {t(`gauntlet.modes.${m}`)}
                </>
              )}
            />
            <LangSpan t={language} className={lb.screenLanguage} />
            <GauntletLink label={t("leaderboard.play")} className={lb.play} />
            <Tabs
              tabs={PERIODS}
              value={period}
              onValueChange={setPeriod}
              className={lb.boards}
            >
              <TabList label={t("leaderboard.periodLabel")} className={lb.tabs}>
                {PERIODS.map((p) => (
                  <Tab key={p} value={p} className={lb.tab}>
                    {t(`leaderboard.periods.${p}`)}
                    {p === "week" && (
                      <span className={lb.tabReset} aria-hidden="true">
                        {weekLeft}
                      </span>
                    )}
                  </Tab>
                ))}
              </TabList>
              {PERIODS.map((p) => (
                <LeaderboardBoard
                  key={p}
                  period={p}
                  board={leaderboards.boards[mode][p]}
                  language={language}
                  resetsIn={t("leaderboard.resetsIn", { time: weekLeft })}
                  onOpenSignIn={openSignIn}
                />
              ))}
            </Tabs>
          </main>
        );
      }}
    </AreaScreen>
  );
}
