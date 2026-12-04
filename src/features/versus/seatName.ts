import type { RoomSnapshot, Seat } from "@/features/versus/versus";
import { strings } from "@/i18n/strings";

/** A seat's name as the room shows it: the account's name, or GUEST. */
export const seatName = (s: RoomSnapshot, seat: Seat) =>
  (s.players[seat]?.name ?? strings.versus.guest).toUpperCase();
