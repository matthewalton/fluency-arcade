import type { RoomSnapshot, Seat } from "./versus.ts";

/** A seat's name as the room shows it: the account's name, or GUEST. */
export const seatName = (
  s: RoomSnapshot,
  seat: Seat,
  t: (key: "versus.guest") => string,
) => (s.players[seat]?.name ?? t("versus.guest")).toUpperCase();
