import { useSyncExternalStore } from "react";

import { isStrangerSeat } from "./versusSeat";

const noSubscribe = () => () => {};

/** Whether FIND OPPONENT paired this browser into the room, read after hydration (false on the server). Such a room never shows its code: there is nobody else to invite. */
export const useStrangerSeat = (code: string) =>
  useSyncExternalStore(
    noSubscribe,
    () => isStrangerSeat(code),
    () => false,
  );
