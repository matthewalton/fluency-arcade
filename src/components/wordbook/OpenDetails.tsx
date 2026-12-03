import { useQuery } from "@tanstack/react-query";
import type { ComponentProps } from "react";

import { wordStatsQuery } from "@/lib/wordStats";

import { Details } from "./Details";

/**
 * An opened row's stats: the round log's part comes from the word stats
 * route through TanStack Query, holding its place until it arrives (at once
 * when hovering or focusing the row fetched it, or it was opened before).
 */
export function OpenDetails(
  props: Omit<ComponentProps<typeof Details>, "detail">,
) {
  const { data, isError } = useQuery(
    wordStatsQuery(props.pack.meta.id, props.entry.itemId),
  );

  return (
    <Details {...props} detail={data ?? (isError ? "failed" : undefined)} />
  );
}
