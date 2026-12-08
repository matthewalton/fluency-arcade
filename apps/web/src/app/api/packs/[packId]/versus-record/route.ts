import { isPackId } from "@fluency-arcade/core/packs/index";

import { readVersusRecord } from "@/features/versus/server/data/versusRecord";
import { recordGet } from "@/features/versus/server/versusAccountRoutes";
import { currentUserId } from "@/server/auth";

/** The signed-in account's versus record with its rating in the pack, for the mobile app: the read behind the web's FULL RECORD dialog. */
export const GET = recordGet({ currentUserId, isPackId, readVersusRecord });
