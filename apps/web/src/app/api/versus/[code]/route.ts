import { SEAT_TOKEN_HEADER } from "@fluency-arcade/core/features/versus/versus";
import type { NextRequest } from "next/server";

import { roomState } from "@/features/versus/server/versusPoll";

/**
 * The room as it stands for the seat whose token the request carries. A
 * route handler, not a server action: the browser's polls and catch-up asks
 * then never queue in front of an answer (server actions run one at a time).
 */
export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/api/versus/[code]">,
) {
  const { code } = await ctx.params;
  const view = await roomState(code, request.headers.get(SEAT_TOKEN_HEADER));

  return Response.json(view, { headers: { "Cache-Control": "no-store" } });
}
