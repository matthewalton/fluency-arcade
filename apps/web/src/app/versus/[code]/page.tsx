import {
  cleanCode,
  isRoomCode,
} from "@fluency-arcade/core/features/versus/versus";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { RoomFallback } from "@/features/versus/RoomFallback";
import { VersusScreen } from "@/features/versus/VersusScreen";
import { getCurrentUser } from "@/server/data/user";

export async function generateMetadata({
  params,
}: PageProps<"/versus/[code]">): Promise<Metadata> {
  // A 404 here too, so its tab says the page wasn't found rather than Versus.
  roomFrom((await params).code);
  const t = await getTranslations();

  return {
    title: t("versusArea.title"),
    // Rooms expire: kept out of search, but crawlable so the noindex is read.
    robots: { index: false },
  };
}

/** A versus room: the link a friend opens joins it directly. The room loads in the browser. Accounts only: a guest goes back to the hub. */
export default function VersusPage({ params }: PageProps<"/versus/[code]">) {
  // The code is only known per request, so it streams in behind the static shell.
  return (
    <Suspense fallback={<RoomFallback />}>
      <Room params={params} />
    </Suspense>
  );
}

async function Room({ params }: Pick<PageProps<"/versus/[code]">, "params">) {
  const room = roomFrom((await params).code);

  // Keyed by the code: FIND OPPONENT can move a waiter to another room, which starts fresh.
  return (
    <>
      <Suspense>
        <GuestToHub />
      </Suspense>
      <VersusScreen key={room} code={room} />
    </>
  );
}

/**
 * Accounts only: sends a guest back to the hub. Beside the room rather than
 * in front of it, so a joiner's room starts loading at once and is on the
 * channel before the countdown ends; the server refuses a guest's room calls
 * anyway.
 */
async function GuestToHub() {
  if (!(await getCurrentUser())) {
    redirect("/");
  }

  return null;
}

/** The room a URL's code names; a 404 for none. */
function roomFrom(code: string) {
  const room = cleanCode(decodeURIComponent(code));

  // Too short to be a room code, as the old bot game's `/versus/bot` is (#525): not a page.
  if (!isRoomCode(room)) {
    notFound();
  }

  return room;
}
