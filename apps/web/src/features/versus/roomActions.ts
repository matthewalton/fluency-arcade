/** Which room button is waiting on the server; null when all are ready. */
type Busy = "find" | "create" | "join" | null;

interface RoomActionsState {
  busy: Busy;
  /** The message under the buttons; null when there is none. */
  error: string | null;
}

type RoomActionsAction =
  | { type: "start"; busy: Exclude<Busy, null> }
  | { type: "failed"; error: string }
  | { type: "cleared" }
  | { type: "left" };

export const START: RoomActionsState = { busy: null, error: null };

export function roomActionsReducer(
  state: RoomActionsState,
  action: RoomActionsAction,
): RoomActionsState {
  switch (action.type) {
    case "start":
      return { busy: action.busy, error: null };
    case "failed":
      return { busy: null, error: action.error };
    case "cleared":
      return { ...state, error: null };
    case "left":
      // A press that took the player into a room never got a "failed", and
      // the kept screen (cacheComponents) would show it busy on return.
      return START;
  }
}
