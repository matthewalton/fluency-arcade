/** Everything an account keeps, table by table (`src/server/schema.ts`). */
export function AccountDataSection() {
  return (
    <>
      <h2>What we keep when you sign in</h2>
      <p>
        Signing in is optional. When you sign in with Google, GitHub, Discord or
        Apple, or with an email and password, we keep:
      </p>
      <ul>
        <li>
          <strong>Your profile:</strong> your name, email address (and whether
          the provider has verified it) and the address of your profile picture,
          as the provider gives them.
        </li>
        <li>
          <strong>Your sign-in accounts:</strong> for each provider you sign in
          or link with, its id for your account, the access, refresh and ID
          tokens it issues with their expiry times, and the permissions (scopes)
          you granted. If you sign in with an email and password, we keep your
          password only as a salted hash, never the password itself.
        </li>
        <li>
          <strong>Your sessions:</strong> a session token kept in a cookie, its
          expiry, and the IP address and browser user agent you signed in from.
          During sign-in we also keep short-lived checks that expire within
          minutes, and a password reset link&apos;s code, which expires within
          an hour.
        </li>
        <li>
          <strong>Your game data:</strong> your best score for each language and
          minigame; your daily challenge streak; each Gauntlet run you finish
          (language, mode, rounds survived and when it ended), which makes your
          best run; each duel you finish (language, minigame, direction, score,
          stage reached, rounds, start and end time); each round in it (the word
          or sentence asked, whether you were right, wrong or out of time, the
          answer you gave and how long you took); and totals for each word and
          sentence (right, wrong and timed-out counts, when you first and last
          saw it and last missed it), which make your Wordbook and missed-word
          practice.
        </li>
        <li>
          <strong>Versus:</strong> your account in the room&apos;s seat, your
          name (shown to your opponent), the answers you give in each round, and
          a record of each finished match (minigame, both players&apos; names,
          winner, hearts left and when it ended), which makes your Versus
          record; and for each language, your Versus rating and how many rated
          matches you have played.
        </li>
        <li>
          <strong>Arena:</strong> for each language, your Arena rating and how
          many matches you have played; each Arena match (both players&apos;
          accounts and languages, ratings before and after, hearts left, winner,
          how it ended, when it started and ended, how long you waited for an
          opponent, the attacks each of you sent, cancelled and landed, and
          whether you asked for a rematch); and each challenge in it (the word
          or sentence asked, the minigame, the answer you gave, whether you were
          right, wrong or too slow, the attacks that landed on it, and when).
          Your opponent sees your name, language and Arena rating.
        </li>
      </ul>
    </>
  );
}
