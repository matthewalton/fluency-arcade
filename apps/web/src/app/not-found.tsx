import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { NotFoundScreen } from "@/components/NotFoundScreen";
import { InChosenPack } from "@/features/language/InChosenPack";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();

  return { title: t("notFound.pageTitle") };
}

/** Any URL that isn't one of the game's pages, in the chosen pack's colours. */
export default function NotFound() {
  return (
    <Suspense fallback={<NotFoundScreen />}>
      <InChosenPack>
        <NotFoundScreen />
      </InChosenPack>
    </Suspense>
  );
}
