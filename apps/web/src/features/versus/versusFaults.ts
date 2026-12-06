import * as Sentry from "@sentry/nextjs";

import type { RoomSnapshot } from "@/features/versus/versus";

/**
 * What went wrong with a browser's line to its room's Ably channel, in
 * Ably's own state names: `suspended` (down longer than Ably keeps a dropped
 * seat present), `failed` (Ably refused the connection) or `attach-failed`
 * (Ably refused the room's channel).
 */
export type RoomFault = "suspended" | "failed" | "attach-failed";

/** Ably's error code, when Ably refused; how long the line was down, when suspended. */
export interface FaultDetail {
  ablyCode?: number;
  downSeconds?: number;
}

/** Reports a room's Ably fault to Sentry (#400), tagged like the server's versus reports; never a player's name. */
export function reportRoomFault(
  fault: RoomFault,
  detail: FaultDetail,
  snapshot: RoomSnapshot | null,
): void {
  Sentry.captureMessage(`versus Ably connection ${fault}`, {
    level: "error",
    tags: {
      area: "versus",
      kind: fault,
      minigame: snapshot?.minigame,
      match: snapshot?.match,
    },
    extra: { ...detail },
  });
}
