import type { Metadata } from "next";
import { Suspense } from "react";

import { RoomFallback } from "@/features/versus/RoomFallback";
import { cleanCode } from "@/features/versus/versus";
import { VersusScreen } from "@/features/versus/VersusScreen";
import { PackInterfaceText } from "@/i18n/PackInterfaceText";
import { getShellTranslations } from "@/i18n/shellTranslations";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getShellTranslations();

  return {
    title: t("versusArea.title"),
    // Rooms expire: kept out of search, but crawlable so the noindex is read.
    robots: { index: false },
  };
}

/** A versus room: the link a friend opens joins it directly. The room loads in the browser. */
export default function VersusPage({ params }: PageProps<"/versus/[code]">) {
  // The code is only known per request, so it streams in behind the static shell.
  return (
    <Suspense fallback={<RoomFallback />}>
      <Room params={params} />
    </Suspense>
  );
}

async function Room({ params }: Pick<PageProps<"/versus/[code]">, "params">) {
  const { code } = await params;
  const room = cleanCode(decodeURIComponent(code));

  // Keyed by the code: FIND OPPONENT can move a waiter to another room, which starts fresh.
  return (
    <PackInterfaceText>
      <VersusScreen key={room} code={room} />
    </PackInterfaceText>
  );
}
