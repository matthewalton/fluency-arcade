import { matchEnded, type RoomView } from "@/features/versus/versus";

import { currentUserId } from "../../../server/auth";
import { advance } from "./versusDeal";
import { reportVersusWarning } from "./versusHealth";
import { settledSnapshot } from "./versusNextGame";
import { moveWaiter } from "./versusOpenRooms";
import { refused, seated } from "./versusRequest";
import { checkPresence, closeLater, reload } from "./versusRoom";
import { lateRoundMs } from "./versusRules";
import { broadcast, recordMatch, snapshotOf } from "./versusSnapshot";

import "server-only";

/**
 * The room as it stands, for the seat this token holds. Also ends a round
 * whose time is up, lets a seat gone from Ably presence leave, and moves
 * the waiter in an open room into an older one (ADR 0012, Matchmaking).
 * A guest is refused as for a missing room.
 */
export async function roomState(
  rawCode: unknown,
  rawToken: unknown,
): Promise<RoomView> {
  if (!(await currentUserId())) {
    return refused({ error: "missing" });
  }

  const now = new Date();
  const found = await seated(rawCode, rawToken, now);

  if ("error" in found) {
    return refused(found);
  }

  if (found.seat === "p1" && found.room.openSince) {
    const moved = await moveWaiter(found.room, now);

    if (moved) {
      return { ok: false, error: "moved", ...moved };
    }
  }

  const before = await snapshotOf(found.room, now);
  const room = (await checkPresence(found.room, now))
    ? await reload(found.room)
    : found.room;

  const ended = await advance(room, now);
  const late = ended && lateRoundMs(ended, now);

  // Rounds end at their deadline only when someone asks, so a late one means nobody was asking.
  if (late) {
    reportVersusWarning("late-round", room, { lateSeconds: late / 1000 });
  }

  const settled = await settledSnapshot(room, now);
  const { snapshot } = settled;

  // A round past its deadline just ended the match here (every Typing race ends this way): the room closes later, as after a winning answer.
  if (!matchEnded(before) && matchEnded(snapshot)) {
    await closeLater(settled.room, now);
  }

  if (snapshot.seq !== before.seq || settled.room !== room) {
    await broadcast(snapshot);
  }

  // Also catches a rival who just left, and retries a write that failed before. A route handler can't update VERSUS_TAG: leaving the room does, and the record's 30-second cacheLife covers the rest.
  await recordMatch(settled.room, snapshot, now);

  return { ok: true, seat: found.seat, snapshot };
}
