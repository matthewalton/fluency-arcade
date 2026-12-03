/** What a guest leaves behind: browser settings, and anonymous Versus rooms. */
export function GuestSection() {
  return (
    <>
      <h2>Playing as a guest</h2>
      <p>
        You can play without an account. As a guest, nothing that identifies you
        is kept on our servers. The language you chose is kept in one cookie, so
        each page arrives in that language; it is sent with each page you load
        and not stored anywhere else. Your other settings (sound, game options,
        and the Wordbook&apos;s tab and filters) stay in your browser&apos;s
        local storage and are never sent to us.
      </p>
      <p>
        If you play Versus as a guest, the room keeps the answers you give in
        each round and a hashed secret that holds your seat (your browser keeps
        the secret for that tab only). It has no name or account. A room expires
        shortly after its last match, and expired rooms are deleted with their
        rounds. The result of a finished match (who won and the hearts left) is
        kept without your name.
      </p>
    </>
  );
}
