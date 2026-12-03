import { GAME_NAME } from "@/config/game";

/** Why there is no cookie banner: only strictly necessary sign-in cookies. */
export function CookiesSection() {
  return (
    <>
      <h2>Cookies</h2>
      <p>
        {GAME_NAME} uses only strictly necessary cookies: the sign-in session
        cookie, and short-lived cookies that secure the sign-in itself. Guests
        get none. There are no analytics and no advertising cookies, so there is
        no cookie banner. This policy will be updated before any analytics or
        advertising is added.
      </p>
    </>
  );
}
