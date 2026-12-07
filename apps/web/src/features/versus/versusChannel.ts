import type { RoomSnapshot } from "@/features/versus/versus";
import { roomChannel } from "@/features/versus/versus";
import { reportRoomFault } from "@/features/versus/versusFaults";
import type { RealtimeGrant } from "@/lib/realtime";
import { listenToChannel } from "@/lib/realtimeLine";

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
  return listenToChannel(roomChannel(code), getToken, {
    onMessage: (name, data) => {
      if (name === "room") {
        // The server publishes only snapshots under this name.
        handlers.onSnapshot(data as RoomSnapshot);
      }
    },
    onLeave: handlers.onLeave,
    onOpen: handlers.onOpen,
    onFault: (fault, detail) => {
      reportRoomFault(fault, detail, handlers.snapshot());
    },
  });
}
