import { VERSUS_POSTS } from "@/features/versus/server/versusAppRoutes";

/** A Typing race seat's finished words, for the mobile app: the web's `sendRaceWords` action. The body is `{ from, words }`. */
export const POST = VERSUS_POSTS.raceWords;
