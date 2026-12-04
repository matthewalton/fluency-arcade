import { Suspense } from "react";

import { NotFoundScreen } from "@/components/NotFoundScreen";
import { InChosenPack } from "@/features/language/InChosenPack";

/** Any URL that isn't one of the game's pages, in the chosen pack's colours. */
export default function NotFound() {
  return (
    <Suspense fallback={<NotFoundScreen />}>
      <InChosenPack outsidePack>
        <NotFoundScreen />
      </InChosenPack>
    </Suspense>
  );
}
