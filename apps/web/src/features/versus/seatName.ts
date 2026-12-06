import type { RoomSnapshot, Seat } from "@/features/versus/versus";
import type { Translator } from "@/i18n/translator";

/** A seat's name as the room shows it: the account's name, or GUEST. */
export const seatName = (s: RoomSnapshot, seat: Seat, t: Translator) =>
  (s.players[seat]?.name ?? t("versus.guest")).toUpperCase();
