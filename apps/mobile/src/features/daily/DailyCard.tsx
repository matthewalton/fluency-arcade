import {
  msUntilNextDay,
  timeLeft,
  utcDay,
} from "@fluency-arcade/core/features/daily/daily";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { useTranslations } from "use-intl";

import { HubCard } from "@/features/hub/HubCard";
import { useClock } from "@/lib/useClock";
import { colors } from "@/theme/theme";

import { timeLeftLabel } from "./dailyLabels";
import { dailyQuery } from "./dailyStatus";
import { PixelFlame } from "./PixelFlame";

/**
 * The hub's DAILY card, for a signed-in account: the daily challenge and its
 * streak, or the wait for the next one once today's is done, when it is
 * muted and opens nothing. Until the status is read (or while offline) it is
 * the card's frame with an empty line, so the account never sees a wrong
 * count.
 */
export function DailyCard({ packId }: { packId: string }) {
  const t = useTranslations();
  const router = useRouter();
  const deviceNow = useClock();
  const { data, refetch } = useQuery(dailyQuery(packId));
  const status = data?.status;
  // The server's clock, not the phone's: the day changes when the server says so.
  const now = new Date(deviceNow + (data?.ahead ?? 0));
  const stale = status != null && status.day !== utcDay(now);

  // A new UTC day started while the hub was open: read today's status.
  useEffect(() => {
    if (stale) {
      void refetch();
    }
  }, [stale, refetch]);

  if (!status || stale) {
    return (
      <HubCard
        icon={<PixelFlame card={{ color: colors.accent }} />}
        name={t("daily.tag")}
        line={null}
        edge={colors.accent}
      />
    );
  }

  const streak =
    status.streak === 1
      ? t("daily.streakOne")
      : t("daily.streak", { n: status.streak });

  if (status.doneToday) {
    const ms = msUntilNextDay(now);
    const left = timeLeft(ms);
    const time =
      "hours" in left
        ? t("daily.hours", { h: left.hours })
        : t("daily.minutes", { m: left.minutes });

    return (
      <HubCard
        icon={<PixelFlame card={{ color: colors.muted }} />}
        name={t("daily.tag")}
        line={t("daily.next", { streak, time })}
        lineLabel={t("daily.nextAria", {
          streak,
          time: timeLeftLabel(ms, t),
        })}
        edge={colors.muted}
        dim
      />
    );
  }

  return (
    <HubCard
      icon={<PixelFlame card={{ color: colors.accent }} />}
      name={t("daily.tag")}
      line={streak}
      edge={colors.accent}
      onPress={() => router.push("/daily")}
    />
  );
}
