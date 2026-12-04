import type { RoomView } from "@/game/versus";

import { ownPairsOf } from "./versusAnswer";
import { advance } from "./versusDeal";
import { settledSnapshot } from "./versusNextGame";
import { refused, seated } from "./versusRequest";
import { checkPresence, reload } from "./versusRoom";
import { broadcast, recordMatch, snapshotOf } from "./versusSnapshot";

import "server-only";

/**
 * The room as it stands, for the seat this token holds. Also ends a round
 * whose time is up, and lets a seat gone from Ably presence leave.
 */
export async function roomState(
  rawCode: unknown,
  rawToken: unknown,
): Promise<RoomView> {
  const now = new Date();
  const found = await seated(rawCode, rawToken, now);

  if ("error" in found) {
    return refused(found);
  }

  const before = (await snapshotOf(found.room, now)).seq;
  const room = (await checkPresence(found.room, now))
    ? await reload(found.room)
    : found.room;

  await advance(room, now);
  const settled = await settledSnapshot(room, now);
  const { snapshot } = settled;

  if (snapshot.seq !== before || settled.room !== room) {
    await broadcast(snapshot);
  }

  // Also catches a rival who just left, and retries a write that failed before.
  await recordMatch(settled.room, snapshot, now);

  return {
    ok: true,
    seat: found.seat,
    snapshot,
    own: await ownPairsOf(settled.room, found.seat),
  };
}
