import type { RoomSnapshot, Seat } from "@/features/versus/versus";
import type { Strings } from "@/i18n/en";

/** A seat's name as the room shows it: the account's name, or GUEST. */
export const seatName = (s: RoomSnapshot, seat: Seat, strings: Strings) =>
  (s.players[seat]?.name ?? strings.versus.guest).toUpperCase();
