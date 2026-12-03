import { Suspense } from "react";

import { InChosenPack } from "@/components/InChosenPack";
import { NotFoundScreen } from "@/components/NotFoundScreen";
import { PageSkeleton } from "@/components/PageSkeleton";

/** Any URL that isn't one of the game's pages, in the chosen pack's colours. */
export default function NotFound() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <InChosenPack>
        <NotFoundScreen />
      </InChosenPack>
    </Suspense>
  );
}
