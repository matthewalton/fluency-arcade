import { join } from "@/server/localRealtime";
import { onAbly } from "@/server/realtime";

const notFound = () => new Response(null, { status: 404 });

/**
 * The local stand-in's line to a browser (ADR 0022): the channel's protocol
 * messages as Server-Sent Events, for a token from `listenGrant`. Not found on
 * the live site, which uses Ably, nor for a token that is unknown or used.
 */
export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/realtime/[token]">,
) {
  if (onAbly()) {
    return notFound();
  }

  const { token } = await ctx.params;
  const encoder = new TextEncoder();
  // `start` runs inside the constructor, so the controller is set before `join` sends anything.
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const stream = new ReadableStream<Uint8Array>({
    start(c) {
      controller = c;
    },
    // The browser went away.
    cancel() {
      close?.();
    },
  });
  const close = join(token, (m) => {
    // A browser that left before `cancel` ran: close its line, so one gone browser never stops a publish reaching the rest.
    try {
      controller.enqueue(encoder.encode(`data: ${JSON.stringify(m)}\n\n`));
    } catch {
      close?.();
    }
  });

  if (!close) {
    return notFound();
  }

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-store",
    },
  });
}
