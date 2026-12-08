import type { RoomSnapshot } from "@fluency-arcade/core/features/versus/versus";
import {
  isRoomSnapshot,
  roomChannel,
} from "@fluency-arcade/core/features/versus/versus";
import type { RealtimeGrant } from "@fluency-arcade/core/lib/realtime";
import { listenToChannel } from "@fluency-arcade/core/lib/realtimeLine";

import { reportRoomFault } from "@/features/versus/versusFaults";
import { BROWSER_LINE } from "@/lib/browserLine";

/**
 * A browser's line to its room's channel (ADR 0012): the server's snapshots,
 * and someone else leaving the room's presence. Faults go to Sentry with the
 * room's minigame and match.
 */
export function listenToRoom(
  code: string,
  getToken: () => Promise<RealtimeGrant | null>,
  handlers: {
    onSnapshot: (s: RoomSnapshot) => void;
    /** Someone else's presence left the channel: the server may want to know. */
    onLeave: () => void;
    onOpen: (open: boolean) => void;
    /** The room as last seen, for a fault report's minigame and match. */
    snapshot: () => RoomSnapshot | null;
  },
): () => void {
  return listenToChannel(
    roomChannel(code),
    getToken,
    {
      onMessage: (name, data) => {
        // The server publishes snapshots under this name; anything else is dropped.
        if (name === "room" && isRoomSnapshot(data)) {
          handlers.onSnapshot(data);
        }
      },
      onLeave: handlers.onLeave,
      onOpen: handlers.onOpen,
      onFault: (fault, detail) => {
        reportRoomFault(fault, detail, handlers.snapshot());
      },
    },
    BROWSER_LINE,
  );
}
