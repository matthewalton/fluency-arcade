"use client";

import type { ComponentProps } from "react";

import { useWordbookHref } from "../wordbook/useWordbookHref";
import { HubCard } from "./HubCard";

/** STUDY, to the Wordbook in the tab, search, filters and ORDER this browser remembers for `packId`. */
export function RememberedStudyCard({
  packId,
  ...card
}: Omit<ComponentProps<typeof HubCard>, "href"> & { packId: string }) {
  return <HubCard href={useWordbookHref(packId)} {...card} />;
}
