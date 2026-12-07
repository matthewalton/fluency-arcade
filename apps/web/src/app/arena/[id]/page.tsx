import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { ArenaMatchScreen } from "@/features/arena/ArenaMatchScreen";
import { arenaMatchView } from "@/features/arena/server/data/arenaMatchView";
import { RoomFallback } from "@/features/versus/RoomFallback";
import { getCurrentUser } from "@/server/data/user";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();

  return {
    title: t("arena.title"),
    robots: { index: false },
  };
}

/**
 * An Arena match (#418). The server reads the player's view of it in the
 * Suspense hole (#563); the browser then polls and listens for its moves.
 * Accounts only: a guest goes back to the hub.
 */
export default function ArenaMatchPage({ params }: PageProps<"/arena/[id]">) {
  // The id is only known per request, so it streams in behind the static shell.
  return (
    <Suspense fallback={<RoomFallback arena />}>
      <Match params={params} />
    </Suspense>
  );
}

async function Match({ params }: Pick<PageProps<"/arena/[id]">, "params">) {
  const { id } = await params;
  const view = await arenaMatchView(id);

  // Both pressed REMATCH: the new match is the one to play.
  if (view?.rematchId) {
    redirect(`/arena/${view.rematchId}`);
  }

  // Keyed by the id: a rematch is a new match, which starts fresh.
  return (
    <>
      <Suspense>
        <GuestToHub />
      </Suspense>
      <ArenaMatchScreen key={id} id={id} initial={view} />
    </>
  );
}

/** Accounts only: sends a guest back to the hub, beside the match so it starts loading at once. */
async function GuestToHub() {
  if (!(await getCurrentUser())) {
    redirect("/");
  }

  return null;
}
