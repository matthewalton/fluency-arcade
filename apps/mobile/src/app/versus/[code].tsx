import { Redirect, useLocalSearchParams } from "expo-router";

import { useSignedIn } from "@/features/account/authClient";
import { RoomScreen } from "@/features/versus/RoomScreen";

/** A versus room by its code, for a signed-in account. */
export default function VersusRoomPage() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const signedIn = useSignedIn();

  // A guest can't play Versus (#519); signing out mid-room lands on the first screen.
  if (!signedIn) {
    return <Redirect href="/" />;
  }

  // Keyed by the code: another room is a fresh seat and line.
  return <RoomScreen key={code} code={code} />;
}
