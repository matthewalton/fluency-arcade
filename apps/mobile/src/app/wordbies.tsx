import { loadPack } from "@fluency-arcade/core/packs/index";
import { Redirect, useRouter } from "expo-router";
import { Suspense, use } from "react";

import { Screen } from "@/components/Screen";
import { useSettings } from "@/features/settings/SettingsProvider";
import { Wordbies } from "@/features/wordbies/Wordbies";

/** A Wordbies run in the chosen language, at the Single player area's difficulty and Word Strike's direction. */
export default function WordbiesPage() {
  const { packId } = useSettings();

  // No language chosen yet: back to the first screen, which asks for one.
  if (packId == null) {
    return <Redirect href="/" />;
  }

  return (
    <Suspense fallback={<Screen>{null}</Screen>}>
      <WordbiesRun packId={packId} />
    </Suspense>
  );
}

/** The run, once the pack's words have arrived. */
function WordbiesRun({ packId }: { packId: string }) {
  const router = useRouter();
  const { difficulty, direction } = useSettings();
  const pack = use(loadPack(packId));

  return (
    <Wordbies
      pack={pack}
      difficulty={difficulty}
      direction={direction}
      onBack={() => router.dismissTo("/single-player")}
    />
  );
}
