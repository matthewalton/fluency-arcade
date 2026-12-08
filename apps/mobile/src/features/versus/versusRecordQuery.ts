import {
  type VersusRecord,
  versusRecordFromJson,
} from "@fluency-arcade/core/features/versus/versusRecord";
import { queryOptions } from "@tanstack/react-query";

import { api } from "@/features/account/api";

/**
 * The signed-in account's versus record with its rating in `packId`, the
 * read behind the web's FULL RECORD dialog. Read again when a match the app
 * played ends (`useVersusRoom`) and when the app comes back to the front, so
 * matches played on the web show.
 */
export const versusRecordQuery = (packId: string) =>
  queryOptions({
    queryKey: ["versus-record", packId],
    queryFn: async (): Promise<VersusRecord> => {
      const response = await api(
        `/api/packs/${encodeURIComponent(packId)}/versus-record`,
      );
      const record = versusRecordFromJson(await response.json());

      if (!record) {
        throw new Error("Not a versus record");
      }

      return record;
    },
  });
