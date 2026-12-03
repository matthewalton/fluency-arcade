import type { Metadata } from "next";

import { LegalScreen } from "@/components/LegalScreen";
import { GAME_NAME } from "@/config/game";
import { OPERATOR, siteCopy } from "@/config/site";
import { strings } from "@/i18n/strings";
import { indexedMetadata } from "@/lib/seo";

export const metadata: Metadata = indexedMetadata(
  siteCopy(),
  "/privacy",
  strings.legal.privacyTitle,
);

const GOOGLE_USER_DATA_POLICY =
  "https://developers.google.com/terms/api-services-user-data-policy";
const ICO_COMPLAINTS = "https://ico.org.uk/make-a-complaint/";

/**
 * The Privacy Policy. Every claim here is checked against what the app
 * keeps (`src/server/schema.ts`, the browser's storage and the services it
 * calls), so change it with them. Long prose, so it lives here rather than
 * in `strings.ts`.
 */
export default function PrivacyPage() {
  const mail = <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>;

  return (
    <LegalScreen screen="privacy" updated="2 December 2026">
      <h2>Who runs {GAME_NAME}</h2>
      <p>
        {GAME_NAME} is run by {OPERATOR.name}, an individual based in the United
        Kingdom, who is the data controller for the personal data described
        here. Contact: {mail}. UK data protection law applies, including the UK
        GDPR.
      </p>

      <h2>Playing as a guest</h2>
      <p>
        You can play without an account. As a guest, nothing that identifies you
        is kept on our servers. Your settings (the language you chose, sound,
        game options, and the Wordbook&apos;s tab and filters) stay in your
        browser&apos;s local storage and are never sent to us.
      </p>
      <p>
        If you play Versus as a guest, the room keeps the answers you give in
        each round and a hashed secret that holds your seat (your browser keeps
        the secret for that tab only). It has no name or account. A room expires
        shortly after its last match, and expired rooms are deleted with their
        rounds. The result of a finished match (who won and the hearts left) is
        kept without your name.
      </p>

      <h2>What we keep when you sign in</h2>
      <p>
        Signing in is optional. When you sign in with Google, GitHub or Discord,
        we keep:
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
          you granted.
        </li>
        <li>
          <strong>Your sessions:</strong> a session token kept in a cookie, its
          expiry, and the IP address and browser user agent you signed in from.
          During sign-in we also keep short-lived checks that expire within
          minutes.
        </li>
        <li>
          <strong>Your game data:</strong> your best score for each language and
          minigame; your daily challenge streak; each duel you finish (language,
          minigame, direction, score, stage reached, rounds, start and end
          time); each round in it (the word or sentence asked, whether you were
          right, wrong or out of time, the answer you gave and how long you
          took); and totals for each word and sentence (right, wrong and
          timed-out counts, when you first and last saw it and last missed it),
          which make your Wordbook and missed-word practice.
        </li>
        <li>
          <strong>Versus:</strong> your account in the room&apos;s seat, your
          name (shown to your opponent), the answers you give in each round, and
          a record of each finished match (minigame, both players&apos; names,
          winner, hearts left and when it ended), which makes your Versus
          record.
        </li>
      </ul>

      <h2>Google user data</h2>
      <p>
        When you sign in with Google, {GAME_NAME} asks only for the basic
        profile scopes: openid, email and profile. We use what Google gives us
        (your name, email address and profile picture) only to create your
        account, sign you in and show your name and picture in the game. We
        don&apos;t call any other Google API with your tokens.
      </p>
      <p>
        Your Google user data is never sold, never used for advertising, and
        never shared with anyone except the hosting and database providers
        listed below, which process it only to run {GAME_NAME}.
      </p>
      <p>
        {GAME_NAME}&apos;s use and transfer of information received from Google
        APIs adheres to the{" "}
        <a href={GOOGLE_USER_DATA_POLICY}>
          Google API Services User Data Policy
        </a>
        , including the Limited Use requirements.
      </p>
      <p>
        GitHub sign-in asks for your public profile and email addresses; Discord
        sign-in asks for your username and email address. Both are used in the
        same way, and only for the same purposes.
      </p>

      <h2>Why we use it</h2>
      <ul>
        <li>
          To give you the game and keep your scores, streak, Wordbook and Versus
          record across devices: this is needed to provide the service you ask
          for (contract).
        </li>
        <li>
          To keep accounts secure, such as the IP address and user agent kept
          with a session: our legitimate interest in protecting your account and
          the service.
        </li>
      </ul>

      <h2>Who processes it</h2>
      <ul>
        <li>
          <strong>Vercel</strong> hosts the site and runs its servers. Like any
          web host, it sees your IP address when your browser loads a page.
        </li>
        <li>
          <strong>Neon</strong> hosts the database that holds everything listed
          above.
        </li>
        <li>
          <strong>Ably</strong> carries the live messages of a Versus room, so
          it sees your IP address while you are in one.
        </li>
        <li>
          <strong>Google Fonts</strong> serves the font for each language&apos;s
          words, so Google sees your IP address and browser when the font loads.
        </li>
      </ul>
      <p>
        These providers may process data outside the United Kingdom, under the
        safeguards UK law requires for such transfers. When you sign in, you
        also use Google, GitHub or Discord under their own privacy policies.
      </p>

      <h2>Cookies</h2>
      <p>
        {GAME_NAME} uses only strictly necessary cookies: the sign-in session
        cookie, and short-lived cookies that secure the sign-in itself. Guests
        get none. There are no analytics and no advertising cookies, so there is
        no cookie banner. This policy will be updated before any analytics or
        advertising is added.
      </p>

      <h2>Keeping and deleting your data</h2>
      <p>
        We keep your account data for as long as your account exists. You can
        delete your account and all its data at any time from the account menu,
        or by emailing {mail}. When you do, your name is also removed from other
        players&apos; Versus records. Deleted data may stay in our database
        provider&apos;s short-term backups until they are overwritten.
      </p>

      <h2>Your rights</h2>
      <p>Under the UK GDPR you can ask us to:</p>
      <ul>
        <li>
          give you a copy of your data (access), including in a reusable format
          (portability);
        </li>
        <li>correct data that is wrong;</li>
        <li>delete your data;</li>
        <li>stop or limit using it (objection and restriction).</li>
      </ul>
      <p>
        Email {mail} and we will reply within one month. If you are unhappy with
        how we handle your data, you can complain to the Information
        Commissioner&apos;s Office (<a href={ICO_COMPLAINTS}>ico.org.uk</a>).
      </p>

      <h2>Children</h2>
      <p>
        {GAME_NAME} is not directed at children under 13, and they should not
        create an account. If you think a child under 13 has signed in, email{" "}
        {mail} and we will delete the account.
      </p>

      <h2>Changes to this policy</h2>
      <p>
        If this policy changes, the new version is posted here with a new date
        at the top.
      </p>
    </LegalScreen>
  );
}
