import {
  isRoomView,
  type RoomView,
  SEAT_TOKEN_HEADER,
} from "@fluency-arcade/core/features/versus/versus";
import type { RoomChoice } from "@fluency-arcade/core/features/versus/versusRounds";
import type { RealtimeGrant } from "@fluency-arcade/core/lib/realtime";

import { api } from "@/features/account/api";

/**
 * The app's calls to the Versus routes (`apps/web/src/app/api/versus/`),
 * one per web server action, each on the same move: the session cookie says
 * who plays, the seat token who sits where. Each rejects when offline, when
 * the server refuses, or when the answer isn't what the route gives.
 */

const room = (code: string) => `/api/versus/${encodeURIComponent(code)}`;

const isObject = (value: unknown): value is object =>
  typeof value === "object" && value !== null;

const hasText = (value: object, key: string): boolean =>
  typeof Reflect.get(value, key) === "string";

/** A POST with the seat token and a JSON body. */
const send = (path: string, token: string | null, body?: unknown) =>
  api(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { [SEAT_TOKEN_HEADER]: token } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

async function roomView(response: Promise<Response>): Promise<RoomView> {
  const view: unknown = await (await response).json();

  if (!isRoomView(view)) {
    throw new Error("The room answered something else");
  }

  return view;
}

/** The room as it stands for this seat: a GET, as the web's polls. */
export const roomState = (code: string, token: string) =>
  roomView(api(room(code), { headers: { [SEAT_TOKEN_HEADER]: token } }));

/** CREATE ROOM: the room's code and the maker's seat token; null if the server made none. */
export async function createRoom(
  choice: RoomChoice & { packId: string },
): Promise<{ code: string; token: string } | null> {
  const made: unknown = await (await send("/api/versus", null, choice)).json();

  if (made === null) {
    return null;
  }

  if (!isObject(made) || !hasText(made, "code") || !hasText(made, "token")) {
    throw new Error("CREATE ROOM answered something else");
  }

  return {
    code: String(Reflect.get(made, "code")),
    token: String(Reflect.get(made, "token")),
  };
}

/** JOIN: this seat's token, or why the room can't be joined. */
export async function joinRoom(
  code: string,
): Promise<{ token: string } | { error: "missing" | "full" }> {
  const joined: unknown = await (await send(`${room(code)}/join`, null)).json();

  if (isObject(joined) && hasText(joined, "token")) {
    return { token: String(Reflect.get(joined, "token")) };
  }

  return {
    error:
      isObject(joined) && Reflect.get(joined, "error") === "full"
        ? "full"
        : "missing",
  };
}

export const answerRound = (
  code: string,
  token: string,
  n: number,
  given: string,
) => roomView(send(`${room(code)}/answer`, token, { n, given }));

export const sendRaceWords = (
  code: string,
  token: string,
  from: number,
  words: readonly string[],
) => roomView(send(`${room(code)}/race-words`, token, { from, words }));

export const requestRematch = (code: string, token: string) =>
  roomView(send(`${room(code)}/rematch`, token));

export async function leaveRoom(code: string, token: string): Promise<void> {
  await send(`${room(code)}/leave`, token);
}

export async function sawMatchEnd(code: string, token: string): Promise<void> {
  await send(`${room(code)}/saw-end`, token);
}

/** What lets this seat listen to its room's channel; null if the seat is gone. */
export async function listenToken(
  code: string,
  token: string,
): Promise<RealtimeGrant | null> {
  const grant: unknown = await (
    await send(`${room(code)}/listen`, token)
  ).json();

  if (!isObject(grant) || !hasText(grant, "token")) {
    return null;
  }

  const via: unknown = Reflect.get(grant, "via");

  return via === "ably" || via === "local"
    ? { via, token: String(Reflect.get(grant, "token")) }
    : null;
}
