import * as Sentry from "@sentry/nextjs";

import type { RoomSnapshot } from "@/features/versus/versus";
import type { FaultDetail, LineFault } from "@/lib/realtimeLine";

/** Reports a room's Ably fault to Sentry (#400), tagged like the server's versus reports; never a player's name. */
export function reportRoomFault(
  fault: LineFault,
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
