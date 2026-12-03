/** The services that see player data, and the transfers outside the UK. */
export function ProcessorsSection() {
  return (
    <>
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
    </>
  );
}
