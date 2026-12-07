import { isPackId } from "@fluency-arcade/core/packs/index";

import { loadBestRuns } from "@/features/gauntlet/server/data/gauntlet";
import { gauntletBestsGet } from "@/features/gauntlet/server/gauntletRoutes";
import { currentUserId } from "@/server/auth";

/** The signed-in account's best Gauntlet run per mode in one pack, for the mobile app: the same read as the web's `loadGauntletBests`. */
export const GET = gauntletBestsGet({ currentUserId, isPackId, loadBestRuns });
