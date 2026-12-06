import type { ReactNode } from "react";

import { readChosenPack } from "@/features/language/server/chosenPack";

import { ChosenPackProvider } from "./ChosenPack";

/** A page's Suspense hole: reads the `wd-pack` cookie and renders `children` in that pack. */
export async function InChosenPack({ children }: { children: ReactNode }) {
  const packId = await readChosenPack();

  return <ChosenPackProvider packId={packId}>{children}</ChosenPackProvider>;
}
