import { useLocalSearchParams } from "expo-router";

import { RoomScreen } from "@/features/versus/RoomScreen";

/** A versus room by its code. */
export default function VersusRoomPage() {
  const { code } = useLocalSearchParams<{ code: string }>();

  // Keyed by the code: another room is a fresh seat and line.
  return <RoomScreen key={code} code={code} />;
}
