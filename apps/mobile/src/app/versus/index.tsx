import { getPackShell, loadPack } from "@fluency-arcade/core/packs/index";
import { Redirect } from "expo-router";
import { Suspense, use } from "react";

import { useSettings } from "@/features/settings/SettingsProvider";
import { VersusArea } from "@/features/versus/VersusArea";

/** The Versus page in the chosen language. */
export default function VersusPage() {
  const { packId } = useSettings();

  // No language chosen yet: back to the first screen, which asks for one.
  if (packId == null) {
    return <Redirect href="/" />;
  }

  const pack = getPackShell(packId);

  return (
    // The page shows at once; only which games can deal waits for the pack's words and gaps.
    <Suspense fallback={<VersusArea pack={pack} content={null} />}>
      <VersusWithContent packId={packId} />
    </Suspense>
  );
}

function VersusWithContent({ packId }: { packId: string }) {
  return (
    <VersusArea pack={getPackShell(packId)} content={use(loadPack(packId))} />
  );
}
